/**
 * MobX 6 with the API and the behaviour of MobX 4.15 that extensions rely on.
 *
 * "mobx" is an alias for this file, "@original/mobx" for the library.
 */
import * as mobx from '@original/mobx';
import {$mobx, isObservable} from '@original/mobx';
import type {
    IArrayDidChange,
    IArrayWillChange,
    IArrayWillSplice,
    IComputedFactory,
    IInterceptor,
    Lambda,
} from '@original/mobx';

export * from '@original/mobx';

type Dict = Record<PropertyKey, any>;
type Decorator = (target: any, key: any, descriptor?: any) => any;

const {defineProperty, getOwnPropertyDescriptor, getPrototypeOf} = Object;
const own = (object: any, key: PropertyKey) => !!getOwnPropertyDescriptor(object, key);
const hidden = (object: any, key: PropertyKey, value: any) =>
    defineProperty(object, key, {configurable: true, enumerable: false, value, writable: true});
const isPlain = (value: any) => {
    const proto = value && typeof value === 'object' ? getPrototypeOf(value) : 0;

    return proto === null || proto === Object.prototype;
};

// like MobX 4: no proxies, strict mode off by default, redefinable members
mobx.configure({enforceActions: 'never', safeDescriptors: false, useProxies: 'never'});

// --- order of reactions: MobX 4 notifies the newest observer first, MobX 6 the oldest one

const notifyNewestFirst = function(this: any, callback: any) {
    [...this].reverse().forEach(callback);
};
const invertOrder = (object: any, method: string) => {
    const proto = getPrototypeOf(object);
    const original = proto[method];
    proto[method] = function() {
        this.observers_.forEach = notifyNewestFirst;

        return original.call(this);
    };
};
invertOrder(mobx.createAtom(''), 'reportChanged');
invertOrder(mobx.computed(() => 0), 'onBecomeStale_');

/** The administration has a string as key in MobX 4, and a symbol in MobX 6. */
const addStringKey = <T>(target: T): T => {
    own(target, '$mobx') || hidden(target, '$mobx', (target as any)[$mobx]);

    return target;
};

// --- deep conversion: MobX 6 replaces functions by actions, which changes their identity and breaks component classes

const base: any = mobx.observable;
const baseComputed: any = mobx.computed;
const baseAction: any = mobx.action;

const deepEnhancer = (value: any, _: any, name?: string): any => {
    const type = isObservable(value)
        ? 0
        : Array.isArray(value)
            ? 'array'
            : value instanceof Map
                ? 'map'
                : value instanceof Set ? 'set' : 0;

    return type
        ? base[type](value, {name})
        : isPlain(value) && !isObservable(value) ? base.object(value, 0, {name}) : value;
};

// the property which holds the options of an annotation has another name in the production files of mobx
const deep: Dict = {...base.ref};
for (const key in deep) {
    if (deep[key] && deep[key].enhancer) {
        deep[key] = {enhancer: deepEnhancer};
    }
}

/** MobX 6 deletes and adds an existing property to make it observable, MobX 4 keeps its place (e.g. in saved JSON). */
const keepOrder = (object: any, callback: () => void) => {
    const keys = Object.getOwnPropertyNames(object);
    callback();
    const changed = Object.getOwnPropertyNames(object);
    if (keys.some((key, index) => key !== changed[index])) {
        new Set([...keys, ...changed]).forEach((key) => {
            const descriptor = getOwnPropertyDescriptor(object, key);
            if (descriptor && descriptor.configurable) {
                delete object[key];
                defineProperty(object, key, descriptor);
            }
        });
    }
};

const normalize = (options: any): Dict => typeof options === 'string'
    ? {defaultDecorator: deep, name: options}
    : options && options.deep === false
        ? {defaultDecorator: base.ref, ...options}
        : {defaultDecorator: deep, ...options, deep: undefined};

['array', 'box', 'map', 'set'].forEach((type) => {
    const create = base[type];
    base[type] = (value: any, options: any) => create(value, normalize(options));
});

export function extendObservable(target: any, properties: any, decorators?: any, options?: any): any {
    const normalized = normalize(options);
    const annotations: Dict = {};
    Reflect.ownKeys(properties).forEach((key) => {
        annotations[key] = decorators && decorators[key] || (
            getOwnPropertyDescriptor(properties, key)!.get
                ? baseComputed
                : normalized.defaultDecorator
        );
    });

    keepOrder(target, () => {
        mobx.extendObservable(target, properties, annotations, isObservable(target) ? undefined : normalized);
    });

    return addStringKey(target);
}

base.object = (properties: any, decorators: any, options: any) =>
    extendObservable({}, properties, decorators, options);

// --- decorators: work without makeObservable, the members are created when the instance is used for the first time

const members = Symbol();
const initialized = Symbol();

type Member = {annotation: any, descriptor?: any};
const define = (instance: any, key: string, {annotation, descriptor = {}}: Member) => addStringKey(
    mobx.extendObservable(
        instance,
        defineProperty({}, key, {
            configurable: true,
            enumerable: true,
            ...(descriptor.get
                ? {get: descriptor.get, set: descriptor.set}
                : {value: descriptor.initializer ? descriptor.initializer.call(instance) : descriptor.value}
            ),
        }),
        {[key]: annotation}
    )
);

/** Returns what a subclass has declared without a decorator in place of the member. */
const getOverride = (instance: any, key: string) => {
    for (let proto = getPrototypeOf(instance); proto; proto = getPrototypeOf(proto)) {
        const descriptor = getOwnPropertyDescriptor(proto, key);
        if (descriptor) {
            return descriptor.get !== instance[members][key].get ? descriptor : undefined;
        }
    }
};

/**
 * The getter of a subclass is used instead of a computed member. All other members belong to the instance, as in
 * MobX 4, so that the core can write them whatever the subclass has declared.
 */
const isOverridden = (instance: any, key: string) => {
    const {get, set} = instance[members][key].descriptor || {} as any;

    return !!get && !set && !!(getOverride(instance, key) || {} as any).get;
};

const initialize = (instance: any) => {
    if (own(instance, initialized) || own(instance, members)) {
        return;
    }

    hidden(instance, initialized, true);
    for (const key in instance[members]) {
        // replaces a field, but no member that was created before
        own(instance, key) && (mobx.isObservableProp(instance, key) || mobx.isComputedProp(instance, key))
            || isOverridden(instance, key)
            || define(instance, key, instance[members][key]);
    }
};

/**
 * @internal used by extendable: Only creates the members of the core component while it is set up. The members of a
 * subclass follow when they are used, their initial values can depend on other fields of the subclass.
 */
export const _setup = (instance: any, proto: any, callback: () => void) => {
    const base = proto[members] || {};
    const isRedeclared = (key: string) => base[key] !== instance[members][key];
    if (Object.keys(base).some((key) => getOverride(instance, key))) {
        // what the subclass has declared is used until the first member is needed
        callback();

        return;
    }
    for (const key in base) {
        // an overriding getter is used from the beginning
        isRedeclared(key) && (base[key].descriptor || {}).get
            || define(instance, key, base[key]);
    }
    callback();
    for (const key in base) {
        // the subclass has another initial value
        isRedeclared(key) && own(instance, key) && !own(instance, initialized) && mobx.remove(instance, key);
    }
};

const lazy = (annotation: any): Decorator & Dict => Object.assign((target: any, key: any, descriptor: any) => {
    if (!own(target, members)) {
        hidden(target, members, {...target[members]});
        // everything that asks mobx about an instance has to find it initialized
        defineProperty(target, $mobx, {
            configurable: true,
            get() {
                initialize(this);
                const {value} = getOwnPropertyDescriptor(this, $mobx) || {};

                return value;
            },
        });
    }

    const member: Dict = target[members][key] = {annotation, descriptor: descriptor || undefined};
    const get = descriptor && descriptor.get;

    return {
        configurable: true,
        enumerable: !get,
        get: member.get = function(this: any) {
            initialize(this);

            // "super.value" of an overriding getter
            return get && (this[members][key] !== member || isOverridden(this, key)) ? get.call(this) : this[key];
        },
        set(this: any, value: any) {
            initialize(this);
            this[key] = value;
        },
    };
}, annotation);

const isKey = (value: any) => typeof value === 'string' || typeof value === 'symbol';

const observableDecorator = lazy(deep);

export const observable: typeof mobx.observable = Object.assign(
    (value: any, key: any, descriptor: any) => isKey(key)
        ? observableDecorator(value, key, descriptor)
        // MobX 4 accepts null instead of decorators
        : base(value, key || undefined, descriptor),
    base,
    deep,
    {
        deep: observableDecorator,
        ref: lazy(base.ref),
        shallow: lazy(base.shallow),
        struct: lazy(base.struct),
    }
) as any;

const computedDecorator = lazy({...baseComputed});

export const computed: IComputedFactory = Object.assign(
    (value: any, key: any, descriptor: any) => isKey(key)
        ? computedDecorator(value, key, descriptor)
        : typeof value === 'function'
            ? baseComputed(value, typeof key === 'function' ? {set: key} : key)
            : lazy(baseComputed(value)),
    baseComputed,
    {struct: lazy(baseComputed.struct)}
) as any;

// --- actions

const namedAction = (name: any): Decorator => (target, key, descriptor) => {
    if (!descriptor) {
        // class field compiled by TypeScript
        defineProperty(target, key, {
            configurable: true,
            set(value) {
                hidden(this, key, baseAction(name, value));
            },
        });

        return;
    }

    return {
        configurable: true,
        enumerable: false,
        writable: true,
        ...(descriptor.value
            ? {value: baseAction(name, descriptor.value)}
            : {
                initializer(this: any) {
                    return baseAction(name, descriptor.initializer.call(this));
                },
            }
        ),
    };
};

const bindAction = (instance: any, key: any, value: any) =>
    hidden(instance, key, baseAction(key, value.bind(instance)));

export const action: typeof mobx.action = Object.assign(
    (value: any, key: any, descriptor: any) => typeof value === 'function' && !isKey(key)
        ? baseAction(value)
        : typeof key === 'function'
            ? baseAction(value, key)
            : isKey(key)
                ? namedAction(key)(value, key, descriptor)
                : Object.assign(namedAction(value), baseAction(value)),
    baseAction,
    {
        bound: Object.assign((_: any, key: any, descriptor: any) => ({
            configurable: true,
            enumerable: false,
            get(this: any) {
                return descriptor
                    && bindAction(this, key, descriptor.value || descriptor.initializer.call(this))[key];
            },
            set(this: any, value: any) {
                bindAction(this, key, value);
            },
        }), baseAction.bound),
    }
) as any;

export function runInAction<T>(callback: () => T): T;
export function runInAction<T>(name: string, callback: () => T): T;
export function runInAction(name: any, callback?: any) {
    return (callback ? baseAction(name, callback) : baseAction(name))();
}

/** Decorated members create themselves, so there is nothing to do for them. */
export const makeObservable: typeof mobx.makeObservable = (target: any, annotations?: any, options?: any) =>
    annotations ? mobx.makeObservable(target, annotations, options) : target;

/** @internal Used by babel-plugin-mobx-decorators.js for fields, with the same result as "@action" in MobX 4. */
export const defineAction = (instance: any, key: string, value: any) => {
    hidden(instance, key, baseAction(key, value));
};

/** The initial values are only passed by code that babel-plugin-mobx-decorators.js generates for decorated fields. */
export function decorate<T>(target: T, decorators: Dict, initializers: Dict = {}): T {
    const object = typeof target === 'function' ? target.prototype : target;
    for (const key in decorators) {
        const initializer = own(initializers, key) && initializers[key];
        const descriptor = [].concat(decorators[key]).reduce(
            (result: any, decorator: Decorator) => decorator(object, key, result),
            initializer ? {initializer} : getOwnPropertyDescriptor(object, key)
        );
        if (descriptor) {
            defineProperty(object, key, descriptor);
        }
    }

    return target;
}

// --- keys, values, entries, has and get only know observable properties, no plain ones and no computed values

Object.assign(getPrototypeOf((mobx.observable({}) as any)[$mobx]), {
    has_(this: any, key: string) {
        this.keys_();

        return this.values_.has(key);
    },
    keys_(this: any) {
        this.keysAtom_.reportObserved();

        return [...this.values_.keys()].filter((key) =>
            typeof key === 'string' && !mobx.isComputed(this.values_.get(key)));
    },
});

// --- functions with another signature

/** A plain property which was assigned before becomes observable, MobX 6 only assigns it. */
export const set: typeof mobx.set = (object: any, key: any, ...value: any[]) => {
    if (!mobx.isObservableObject(object)) {
        return (mobx.set as any)(object, key, ...value);
    }

    mobx.transaction(() => keepOrder(object, () => {
        const values = value.length ? {[key]: value[0]} : key;
        for (const name in values) {
            const newValue = values[name];
            if (own(object, name) && !mobx.isObservableProp(object, name)) {
                delete (object as any)[name];
            }
            mobx.set(object, name, newValue);
        }
    }));
};

export const isArrayLike = (value: any): value is any[] => Array.isArray(value) || mobx.isObservableArray(value);

const addDisposerKey = (disposer: any) => {
    // "when" without effect returns a promise
    disposer[$mobx] && (disposer.$mobx = disposer[$mobx]);

    return disposer;
};
export const autorun: typeof mobx.autorun = (...args) => addDisposerKey(mobx.autorun(...args));
export const when: typeof mobx.when = (...args: any[]) => addDisposerKey((mobx.when as any)(...args));

/** The states of "dependenciesState", as TypeScript compiles an enum. */
export const IDerivationState: Dict = {NOT_TRACKING: -1, [-1]: 'NOT_TRACKING'};
['UP_TO_DATE', 'POSSIBLY_STALE', 'STALE'].forEach((name, index) => {
    IDerivationState[IDerivationState[name] = index] = name;
});

/** MobX 4 calls the effect with (value, reaction), MobX 6 with (value, previousValue, reaction). */
export const reaction = <T>(
    expression: (r: mobx.IReactionPublic) => T,
    effect: (value: T, previousValue: any, r: mobx.IReactionPublic) => void,
    options?: mobx.IReactionOptions<T, any> | boolean
): mobx.IReactionDisposer => addDisposerKey(mobx.reaction<T, any>(
    expression,
    effect.length === 2
        ? (value: T, _: any, r: mobx.IReactionPublic) => (effect as any)(value, r)
        : effect,
    typeof options === 'boolean' ? {fireImmediately: options} : options
));

export interface ToJSOptions {
    detectCycles?: boolean,
    exportMapsAsObjects?: boolean,
    recurseEverything?: boolean,
}

/** Exports maps as objects and sets as arrays by default. */
export function toJS<T>(source: T, options?: ToJSOptions | boolean): T {
    const {exportMapsAsObjects = true, recurseEverything}: ToJSOptions = Object(options);
    const seen = new Map();
    const convert = (item: any): any => {
        if (!item || typeof item !== 'object' || item instanceof Date || !recurseEverything && !isObservable(item)) {
            return item;
        }
        if (mobx.isBoxedObservable(item)) {
            return convert(item.get());
        }
        if (seen.has(item)) {
            return seen.get(item);
        }

        const isArray = isArrayLike(item);
        const isSet = mobx.isObservableSet(item) || item instanceof Set;
        const isMap = mobx.isObservableMap(item) || item instanceof Map;
        const result: any = isArray || isSet && exportMapsAsObjects
            ? []
            : exportMapsAsObjects || !isSet && !isMap ? {} : isSet ? new Set() : new Map();
        seen.set(item, result);

        if (isArray || isSet || isMap) {
            (item as any).forEach((child: any, key: any) => {
                const converted = convert(child);
                result.push
                    ? result.push(converted)
                    : exportMapsAsObjects
                        ? result[key] = converted
                        : isSet ? result.add(converted) : result.set(key, converted);
            });

            return result;
        }

        if (mobx.isObservableObject(item)) {
            mobx.keys(item);
        }
        for (const key in item) {
            result[key] = convert(item[key]);
        }

        return result;
    };

    return convert(source);
}

export const extendShallowObservable = (target: any, properties: any, decorators?: any) =>
    extendObservable(target, properties, decorators, {deep: false});

// --- methods of observable values

const methods = (object: any, functions: Dict) => {
    for (const key in functions) {
        hidden(getPrototypeOf(object), key, functions[key]);
    }
};
const listeners = {
    intercept(this: any, handler: any) {
        return mobx.intercept(this, handler);
    },
    observe(this: any, listener: any, fireImmediately?: boolean) {
        return (mobx.observe as any)(this, listener, fireImmediately);
    },
};
const copy = function(this: any) {
    return this.slice();
};

methods(base.array(), {
    ...listeners,
    get(this: any, index: number) {
        return this[index];
    },
    move(this: any, from: number, to: number) {
        [from, to].forEach((index) => {
            if (index < 0 || index >= this.length) {
                throw new Error('[mobx.array] Index out of bounds: ' + index);
            }
        });
        if (from !== to) {
            const items = this.slice();
            items.splice(to, 0, items.splice(from, 1)[0]);
            this.replace(items);
        }
    },
    peek: copy,
    // MobX 4 returns a changed copy, MobX 6 changes the array and refuses to do so within a computed value
    reverse(this: any) {
        return this.slice().reverse();
    },
    set(this: any, index: number, value: any) {
        this[index] = value;
    },
    sort(this: any, compare: any) {
        return this.slice().sort(compare);
    },
    toJS: copy,
});

const toPOJO = function(this: any) {
    const result: Dict = {};
    this.forEach((value: any, key: any) => {
        result[key] = value;
    });

    return result;
};

methods(base.map(), {
    ...listeners,
    toJS(this: any) {
        return new Map(this);
    },
    toJSON: toPOJO,
    toPOJO,
});
methods(base.set(), {
    ...listeners,
    toJS(this: any) {
        return new Set(this);
    },
});
methods(base.box(), listeners);
methods(baseComputed(copy), listeners);

// --- fields of MobX 4 which were public because nothing hid them, projects read them (box.value, map._data)

/**
 * Adds fields with the names of MobX 4 to the prototype of a sample. MobX 6 has them too, but with names that differ
 * between its files and are shortened by our build, so they are found by the values that the sample was created with.
 * They are not enumerable and read or write the field itself: nothing is observed, computed or reported.
 */
const fields = (sample: any, names: Record<string, (value: any) => boolean>, proto = getPrototypeOf(sample)) => {
    for (const name in names) {
        const key = Object.keys(sample).find((key) => names[name](sample[key]));
        key && key !== name && defineProperty(proto, name, {
            configurable: true,
            get() {
                return this[key];
            },
            set(value) {
                this[key] = value;
            },
        });
    }
};
const getters = (proto: any, functions: Record<string, (this: any) => any>) => {
    for (const name in functions) {
        defineProperty(proto, name, {configurable: true, get: functions[name]});
    }
};
const is = (expected: any) => (value: any) => value === expected;
const isAtom = (value: any) => !!value && !!value.reportChanged;
const sampleName = 'sample';
const observers = {
    // a list in MobX 4
    observers(this: any) {
        const key = observersKey!;

        return [...this[key]];
    },
};
const sampleAtom: any = mobx.createAtom(sampleName);
const observersKey = Object.keys(sampleAtom).find((key) => sampleAtom[key] instanceof Set);
const {Reaction} = mobx;

fields(sampleAtom, {name: is(sampleName)});
getters(getPrototypeOf(sampleAtom), observers);
fields(base.box(observers, {deep: false, name: sampleName}), {name: is(sampleName), value: is(observers)});

const sampleReaction: any = new Reaction(sampleName, copy);
sampleReaction.track(() => sampleAtom.reportObserved());
fields(sampleReaction, {
    name: is(sampleName),
    observing: (value) => Array.isArray(value) && value[0] === sampleAtom,
    onInvalidate: is(copy),
});
sampleReaction.dispose();
methods(sampleReaction, {
    getDisposer(this: any) {
        const dispose = this.dispose.bind(this);
        dispose[$mobx] = this;

        return addDisposerKey(dispose);
    },
    /** Runs "onInvalidate" at the end of the transaction, the documented start of a reaction made with "new". */
    schedule(this: any) {
        if (!this.isScheduled) {
            this.isScheduled = true;
            mobx._getGlobalState().pendingReactions.push(this);
            // its end runs the reactions
            mobx.transaction(() => {});
        }
    },
});

const sampleComputed: any = baseComputed(copy, {
    context: observers,
    equals: listeners.observe,
    keepAlive: true,
    name: sampleName,
});
fields(sampleComputed, {
    equals: is(listeners.observe),
    keepAlive: is(true),
    name: is(sampleName),
    observing: Array.isArray,
    scope: is(observers),
    // an object with the cause before the first computation and after an error, undefined when nobody observes it
    value: (value) => !!value && typeof value === 'object' && 'cause' in value,
});
getters(getPrototypeOf(sampleComputed), observers);
methods(sampleComputed, {
    /** Computes without keeping the result. */
    peek(this: any) {
        return this.derivation.call(this.scope);
    },
    toJSON(this: any) {
        return this.get();
    },
});

const sampleMap: any = base.map([[sampleName, 1]], {name: sampleName});
fields(sampleMap, {
    _data: (value) => value instanceof Map && value.has(sampleName),
    _hasMap: (value) => value instanceof Map && !value.has(sampleName),
    _keysAtom: isAtom,
    name: is(sampleName),
});
methods(sampleMap, {
    _has(this: any, key: any) {
        return this._data.has(key);
    },
});
const sampleSet: any = base.set([1], {name: sampleName});
fields(sampleSet, {_atom: isAtom, _data: (value) => value instanceof Set, name: is(sampleName)});

const sampleArray: any = base.array([observers], {deep: false, name: sampleName});
fields(sampleArray[$mobx], {
    array: is(sampleArray),
    atom: isAtom,
    values: (value) => Array.isArray(value) && value !== sampleArray && value[0] === observers,
});
methods(sampleArray[$mobx], {
    getArrayLength(this: any) {
        return this.array.length;
    },
    intercept(this: any, handler: any) {
        return mobx.intercept(this.array, handler);
    },
    observe(this: any, listener: any, fireImmediately?: boolean) {
        return (mobx.observe as any)(this.array, listener, fireImmediately);
    },
    setArrayLength(this: any, length: number) {
        this.array.length = length;
    },
    spliceWithArray(this: any, ...args: any[]) {
        return this.array.spliceWithArray(...args);
    },
});

const sampleObject: any = mobx.observable({sample: 1}, undefined, {name: sampleName});
const objectProto = getPrototypeOf(sampleObject[$mobx]);
fields(sampleObject[$mobx], {name: is(sampleName), target: is(sampleObject)});
getters(objectProto, {
    // MobX 4 has a plain object with the boxes and computed values, this one is a view
    values() {
        const {target} = this;
        const getBox = (_: any, key: any) => own(target, key)
            && (mobx.isObservableProp(target, key) || mobx.isComputedProp(target, key))
            ? mobx.getAtom(target, key)
            : undefined;
        const value = new Proxy({} as Dict, {
            get: getBox,
            getOwnPropertyDescriptor: (_, key) => {
                const value = getBox(_, key);

                return value && {configurable: true, enumerable: true, value, writable: true};
            },
            has: (_, key) => !!getBox(_, key),
            ownKeys: () => Object.getOwnPropertyNames(target).filter((key) => getBox(target, key)),
        });
        hidden(this, 'values', value);

        return value;
    },
});
methods(sampleObject[$mobx], {
    getKeys(this: any) {
        return mobx.keys(this.target);
    },
    intercept(this: any, handler: any) {
        return mobx.intercept(this.target, handler);
    },
    observe(this: any, listener: any, fireImmediately?: boolean) {
        return (mobx.observe as any)(this.target, listener, fireImmediately);
    },
    read(this: any, _: any, key: string) {
        return (mobx.getAtom(this.target, key) as any).get();
    },
    remove(this: any, key: string) {
        mobx.remove(this.target, key);
    },
    write(this: any, _: any, key: string, value: any) {
        this.target[key] = value;
    },
});

// "for in" of an array only lists its indexes
Object.keys(getPrototypeOf(sampleArray)).forEach((key) => {
    hidden(getPrototypeOf(sampleArray), key, getPrototypeOf(sampleArray)[key]);
});

// the prototype of observable objects is not ours, so they get the property when they are created
[sampleArray, sampleMap, sampleSet].forEach((sample) => getters(getPrototypeOf(sample), {
    $mobx() {
        return this[$mobx];
    },
}));

declare module '@original/mobx' {
    interface IObservableArray<T = any> {
        get(index: number): T,
        intercept(handler: IInterceptor<IArrayWillChange<T> | IArrayWillSplice<T>>): Lambda,
        move(from: number, to: number): void,
        observe(listener: (change: IArrayDidChange<T>) => void, fireImmediately?: boolean): Lambda,
        peek(): T[],
        set(index: number, value: T): void,
        toJS(): T[],
    }
    interface IObservableValue<T> { // eslint-disable-line @typescript-eslint/no-unused-vars
        intercept(handler: IInterceptor<any>): Lambda,
        observe(listener: (change: any) => void, fireImmediately?: boolean): Lambda,
    }
    interface IComputedValue<T> { // eslint-disable-line @typescript-eslint/no-unused-vars
        observe(listener: (change: any) => void, fireImmediately?: boolean): Lambda,
    }
}
