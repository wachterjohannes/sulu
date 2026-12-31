/**
 * CKEditor uses about twenty functions of the lodash compatible part of es-toolkit, which consider a lot of cases never
 * occurring there. These are the same functions for plain objects, arrays, maps, sets, dates and class instances.
 * Everything else is passed through from the original package, so other packages keep working.
 */
export * from '@original/es-toolkit/compat';

type Customizer = (value: any, key?: PropertyKey, object?: any, stack?: Map<any, any>) => any;
type Path = PropertyKey | ReadonlyArray<PropertyKey>;

export const isObject = (value: any): value is object => value !== null && /^(object|function)$/.test(typeof value);

export const isFunction = (value: any): value is (...args: Array<any>) => any => typeof value === 'function';

export const isString = (value: any): value is string => typeof value === 'string' || value instanceof String;

export function isPlainObject(value: any): boolean {
    if (!isObject(value) || Object.prototype.toString.call(value) !== '[object Object]') {
        return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return prototype === null || Object.getPrototypeOf(prototype) === null;
}

export const isElement = (value: any): boolean => isObject(value)
    && (value as Node).nodeType === 1
    && !isPlainObject(value);

export function isEmpty(value: any): boolean {
    if (value instanceof Map || value instanceof Set) {
        return value.size === 0;
    }

    return typeof value === 'string' || isObject(value) ? Object.keys(value).length === 0 : true;
}

const getKeys = (value: any): Array<PropertyKey> => [
    ...Object.keys(value),
    ...Object.getOwnPropertySymbols(value).filter((key) => Object.prototype.propertyIsEnumerable.call(value, key)),
];

function cloneValue(
    value: any,
    cloneItem: (item: any, key: PropertyKey | undefined, parent: any) => any,
    register: (result: any) => void = () => {}
): any {
    let result: any;

    if (value instanceof Date || value instanceof RegExp) {
        return new (value.constructor as any)(value);
    } else if (value instanceof Map) {
        result = new Map();
        register(result);
        value.forEach((item, key) => result.set(key, cloneItem(item, key, value)));
    } else if (value instanceof Set) {
        result = new Set();
        register(result);
        value.forEach((item) => result.add(cloneItem(item, undefined, value)));
    } else if (Array.isArray(value) || Object.prototype.toString.call(value) === '[object Object]') {
        result = Array.isArray(value)
            ? new Array(value.length)
            : Object.create(Object.getPrototypeOf(value) || Object.prototype);
        register(result);
        getKeys(value).forEach((key) => {
            result[key] = cloneItem(value[key], key, value);
        });
    } else {
        // primitive values, functions, elements and everything else which cannot be copied
        return value;
    }

    return result;
}

export const clone = (value: any): any => cloneValue(value, (item) => item);

export function cloneDeepWith(value: any, customizer: Customizer = () => undefined): any {
    const stack = new Map();

    const cloneItem = (item: any, key?: PropertyKey, parent?: any): any => {
        const customValue = customizer(item, key, parent, stack);

        if (customValue !== undefined) {
            return customValue;
        }

        return stack.has(item) ? stack.get(item) : cloneValue(item, cloneItem, (result) => stack.set(item, result));
    };

    return cloneItem(value);
}

export const cloneDeep = (value: any): any => cloneDeepWith(value);

export function isEqualWith(value1: any, value2: any, customizer: Customizer = () => undefined): boolean {
    const compared = new Map();

    const compare = (item1: any, item2: any, key?: PropertyKey): boolean => {
        const result = customizer(item1, item2, key as any);

        if (result !== undefined) {
            return !!result;
        }

        if (Object.is(item1, item2) || item1 === item2) {
            return true;
        }

        if (!isObject(item1) || !isObject(item2) || isFunction(item1) || isFunction(item2)) {
            return false;
        }

        if (
            Object.prototype.toString.call(item1) !== Object.prototype.toString.call(item2)
            || (item1.constructor !== item2.constructor && !(isPlainObject(item1) && isPlainObject(item2)))
        ) {
            return false;
        }

        if (compared.has(item1)) {
            return compared.get(item1) === item2;
        }

        compared.set(item1, item2);

        if (item1 instanceof Date || item1 instanceof RegExp) {
            return item1 instanceof Date
                ? Object.is(item1.getTime(), (item2 as Date).getTime())
                : String(item1) === String(item2);
        }

        if (item1 instanceof Map) {
            const map = item2 as Map<any, any>;

            return item1.size === map.size
                && [...item1].every(([key, value]) => map.has(key) && compare(value, map.get(key), key));
        }

        if (item1 instanceof Set) {
            const values = [...(item2 as Set<any>)];

            return item1.size === values.length && [...item1].every((value) => {
                const index = values.findIndex((otherValue) => isEqualWith(value, otherValue, customizer));

                return index >= 0 && values.splice(index, 1);
            });
        }

        if (item1 instanceof Node) {
            return false;
        }

        const keys = getKeys(item1);

        return keys.length === getKeys(item2).length
            && (!Array.isArray(item1) || item1.length === (item2 as Array<any>).length)
            && keys.every((key) => Object.hasOwn(item2, key) && compare(item1[key], item2[key], key));
    };

    return compare(value1, value2);
}

export const isEqual = (value1: any, value2: any): boolean => isEqualWith(value1, value2);

function toPath(path: Path): ReadonlyArray<PropertyKey> {
    if (Array.isArray(path)) {
        return path;
    }

    return typeof path === 'string'
        ? Array.from(
            path.matchAll(/[^.[\]]+|\[(?:"([^"]*)"|'([^']*)')\]/g),
            ([key, quoted1, quoted2]) => quoted1 ?? quoted2 ?? key
        )
        : [path as PropertyKey];
}

const isKey = (object: any, path: Path): path is PropertyKey => isObject(object)
    && !Array.isArray(path)
    && (path as PropertyKey) in object;

const getObjectPath = (object: any, path: Path) => isKey(object, path)
    ? [path]
    : toPath(path);

export function get(object: any, path: Path, defaultValue?: any): any {
    const value = getObjectPath(object, path).reduce<any>((parent, key) => parent?.[key], object);

    return value === undefined ? defaultValue : value;
}

const isUnsafeKey = (key: PropertyKey) => key === '__proto__' || key === 'constructor' || key === 'prototype';

export function set<T>(object: T, path: Path, value: any): T {
    const keys = getObjectPath(object, path);

    if (!isObject(object) || keys.some(isUnsafeKey)) {
        return object;
    }

    keys.reduce<any>((parent, key, index) => {
        if (index === keys.length - 1) {
            parent[key] = value;
        } else if (!isObject(parent[key])) {
            parent[key] = /^(0|[1-9]\d*)$/.test(String(keys[index + 1])) ? [] : {};
        }

        return parent[key];
    }, object);

    return object;
}

export function merge(target: any, ...sources: Array<any>): any {
    sources.filter(isObject).forEach((source: any) => {
        for (const key of getKeys(source)) {
            const value = source[key];

            if (isUnsafeKey(key)) {
                continue;
            }

            if (Array.isArray(value)) {
                target[key] = merge(Array.isArray(target[key]) ? target[key] : [], value);
            } else if (typeof value === 'object' && value && isPlainObject(target[key])) {
                target[key] = merge(target[key], value);
            } else if (isPlainObject(value) && (typeof target[key] === 'object' || target[key] === undefined)) {
                target[key] = merge(target[key] || {}, value);
            } else if (value !== undefined || !(key in target)) {
                target[key] = value;
            }
        }
    });

    return target;
}

export function extend(target: any, ...sources: Array<any>): any {
    sources.forEach((source) => {
        // includes the inherited properties
        for (const key in source) {
            target[key] = source[key];
        }
    });

    return target;
}

export function mapValues(object: any, callback: (value: any, key: string, object: any) => any): {[key: string]: any} {
    return Object.fromEntries(Object.keys(object || {}).map((key) => [key, callback(object[key], key, object)]));
}

export function pick(object: any, ...keys: Array<Path>): {[key: string]: any} {
    return Object.fromEntries(
        (keys.flat() as Array<string>)
            .filter((key) => isObject(object) && key in object)
            .map((key) => [key, (object as any)[key]])
    );
}

const entities: {[character: string]: string} = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;'};

export const escape = (text: any): string => String(text ?? '').replace(/[&<>"']/g, (character) => entities[character]);

export const escapeRegExp = (text: any): string => String(text ?? '').replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');

export function debounce(
    callback: (...args: Array<any>) => any,
    delay: number = 0,
    {leading = false, maxWait, trailing = true}: {leading?: boolean, maxWait?: number, trailing?: boolean} = {}
) {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let pendingCall: (() => any) | undefined;
    let lastCall: number | undefined;
    let lastExecution = 0;
    let result: any;

    const execute = () => {
        const call = pendingCall;
        pendingCall = undefined;
        lastExecution = Date.now();
        result = call?.();
    };

    const isDue = (now: number) => lastCall === undefined
        || now - lastCall >= delay
        || (maxWait !== undefined && now - lastExecution >= Math.max(maxWait, delay));

    const flush = () => {
        if (timeout !== undefined) {
            clearTimeout(timeout);
            timeout = undefined;

            if (trailing && pendingCall) {
                execute();
            }

            pendingCall = undefined;
        }

        return result;
    };

    const handleTimeout = () => {
        const now = Date.now();

        if (isDue(now)) {
            flush();

            return;
        }

        const remaining = delay - (now - (lastCall || 0));
        timeout = setTimeout(handleTimeout, maxWait === undefined
            ? remaining
            : Math.min(remaining, Math.max(maxWait, delay) - (now - lastExecution))
        );
    };

    function debounced(this: any, ...args: Array<any>) {
        const now = Date.now();
        const due = isDue(now);
        pendingCall = () => callback.apply(this, args);
        lastCall = now;

        if (timeout === undefined) {
            timeout = setTimeout(handleTimeout, delay);

            if (due) {
                lastExecution = now;

                if (leading) {
                    execute();
                }
            }
        } else if (due && maxWait !== undefined) {
            clearTimeout(timeout);
            timeout = setTimeout(handleTimeout, delay);
            execute();
        }

        return result;
    }

    return Object.assign(debounced, {
        cancel: () => {
            clearTimeout(timeout);
            timeout = undefined;
            pendingCall = undefined;
            lastCall = undefined;
            lastExecution = 0;
        },
        flush,
    });
}

export const throttle = (
    callback: (...args: Array<any>) => any,
    delay: number = 0,
    {leading = true, trailing = true}: {leading?: boolean, trailing?: boolean} = {}
) => debounce(callback, delay, {leading, maxWait: delay, trailing});
