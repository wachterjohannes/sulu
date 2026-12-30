/**
 * MobX 6 with the API and the behaviour of MobX 4.15 that extensions rely on.
 *
 * "mobx" is an alias for this file, "@original/mobx" for the library.
 */
import * as mobx from '@original/mobx';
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

const {$mobx, isObservable} = mobx;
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

const normalize = (options: any): Dict => typeof options === 'string'
    ? {defaultDecorator: deep, name: options}
    : {defaultDecorator: deep, ...options, deep: options && options.deep === false ? false : undefined};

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
                : normalized.deep === false ? base.ref : normalized.defaultDecorator
        );
    });

    return mobx.extendObservable(target, properties, annotations, isObservable(target) ? undefined : normalized);
}

base.object = (properties: any, decorators: any, options: any) =>
    extendObservable({}, properties, decorators, options);

// --- decorators: work without makeObservable, the members are created when the instance is used for the first time

const members = Symbol();
const initialized = Symbol();

const initialize = (instance: any) => {
    if (own(instance, initialized) || own(instance, members)) {
        return;
    }

    hidden(instance, initialized, true);
    for (const key in instance[members]) {
        const {annotation, descriptor = {}} = instance[members][key];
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
        );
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

    const member = target[members][key] = {annotation, descriptor: descriptor || undefined};
    const get = descriptor && descriptor.get;

    return {
        configurable: true,
        enumerable: !get,
        get(this: any) {
            initialize(this);

            // "super.value" of an overriding getter
            return get && this[members][key] !== member ? get.call(this) : this[key];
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

export function decorate<T>(target: T, decorators: Dict): T {
    const object = typeof target === 'function' ? target.prototype : target;
    for (const key in decorators) {
        const descriptor = [].concat(decorators[key]).reduce(
            (result: any, decorator: Decorator) => decorator(object, key, result),
            getOwnPropertyDescriptor(object, key)
        );
        if (descriptor) {
            defineProperty(object, key, descriptor);
        }
    }

    return target;
}

// --- functions with another signature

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

/**
 * MobX 4 makes a key observable if it was added to an observable object by a plain assignment before, MobX 6 only assigns
 * the new value to the plain property, so nobody who reads the keys is notified.
 */
export const set: typeof mobx.set = (target: any, key: any, value?: any): any => {
    if (!mobx.isObservableObject(target)) {
        return (mobx.set as any)(target, key, value);
    }

    mobx.runInAction(() => {
        const values = isKey(key) || typeof key === 'number' ? {[key]: value} : {...key};
        Reflect.ownKeys(values).forEach((name: any) => {
            const descriptor = getOwnPropertyDescriptor(target, name);
            if (descriptor && 'value' in descriptor && descriptor.configurable && !mobx.isObservableProp(target, name)) {
                delete (target as any)[name];
            }
            (mobx.set as any)(target, name, values[name]);
        });
    });

    return target;
};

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
    interface IObservableValue<T> {
        intercept(handler: IInterceptor<any>): Lambda,
        observe(listener: (change: any) => void, fireImmediately?: boolean): Lambda,
    }
    interface IComputedValue<T> {
        observe(listener: (change: any) => void, fireImmediately?: boolean): Lambda,
    }
}
