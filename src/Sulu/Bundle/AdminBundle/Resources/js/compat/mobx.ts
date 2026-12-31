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

    return target;
}

base.object = (properties: any, decorators: any, options: any) =>
    extendObservable({}, properties, decorators, options);

// --- decorators: work without makeObservable, the members are created when the instance is used for the first time

const members = Symbol();
const initialized = Symbol();

const define = (instance: any, key: string, {annotation, descriptor = {} as any}: any) => mobx.extendObservable(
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
);

/** A subclass overrides the member without a decorator, its own getter or value must not be hidden by the member. */
const isOverridden = (instance: any, key: string) => {
    for (let proto = getPrototypeOf(instance); proto; proto = getPrototypeOf(proto)) {
        const descriptor = getOwnPropertyDescriptor(proto, key);
        if (descriptor) {
            return descriptor.get !== instance[members][key].get;
        }
    }

    return false;
};

const initialize = (instance: any) => {
    if (own(instance, initialized) || own(instance, members)) {
        return;
    }

    hidden(instance, initialized, true);
    for (const key in instance[members]) {
        own(instance, key) || isOverridden(instance, key) || define(instance, key, instance[members][key]);
    }
};

/**
 * @internal used by extendable: Only creates the members of the core component while it is set up. The members of a
 * subclass follow when they are used, their initial values can depend on other fields of the subclass.
 */
export const _setup = (instance: any, proto: any, callback: () => void) => {
    const base = proto[members] || {};
    const isRedeclared = (key: string) => base[key] !== instance[members][key];
    for (const key in base) {
        // an overriding getter is used from the beginning
        isOverridden(instance, key)
            || isRedeclared(key) && (base[key].descriptor || {}).get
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
        : base(value, key, descriptor),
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

/** MobX 4 calls the effect with (value, reaction), MobX 6 with (value, previousValue, reaction). */
export const reaction = <T>(
    expression: (r: mobx.IReactionPublic) => T,
    effect: (value: T, previousValue: any, r: mobx.IReactionPublic) => void,
    options?: mobx.IReactionOptions<T, any> | boolean
): mobx.IReactionDisposer => mobx.reaction<T, any>(
    expression,
    effect.length === 2
        ? (value: T, _: any, r: mobx.IReactionPublic) => (effect as any)(value, r)
        : effect,
    typeof options === 'boolean' ? {fireImmediately: options} : options
);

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
