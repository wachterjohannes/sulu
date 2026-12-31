/* eslint-disable max-len */
import * as original from 'es-toolkit/compat';
import * as toolkit from '../es-toolkit';

// compares the results with the package es-toolkit, which CKEditor would import without the alias

jest.mock('@original/es-toolkit/compat', () => jest.requireActual('es-toolkit/compat'), {virtual: true});

class Example {
    list = [1, {a: 1}];
    name = 'example';

    method() {
        return this.name;
    }
}

const element = document.createElement('div');
const symbol = Symbol('test');
const callback = () => 1;

const createValues = (): Array<any> => [
    undefined, null, 0, -0, 1, NaN, '', 'text', true, false, symbol, callback, Example, element,
    [], [1, [2, 3]], [undefined], {}, {a: 1}, {a: {b: [1, {c: 2}]}}, {[symbol]: 1}, Object.create(null), Object.create({inherited: 1}),
    new Example(), new Date(5), new Date(6), /a/g, /b/, new Map(), new Map<any, any>([['a', {b: 1}], [{}, 2]]), new Set(), new Set([1, {a: 1}]),
    {a: undefined}, {b: undefined}, {nodeType: 1}, {date: new Date(5), element, regExp: /a/},
];

test.each(['isElement', 'isEmpty', 'isFunction', 'isObject', 'isPlainObject', 'isString'] as const)('Return the same for "%s"', (name) => {
    expect(createValues().map((value) => toolkit[name](value))).toEqual(createValues().map((value) => original[name](value)));
});

test('Compare values in the same way', () => {
    const values1 = createValues();
    const values2 = createValues();

    values1.forEach((value1, index1) => values2.forEach((value2, index2) => {
        expect([index1, index2, toolkit.isEqual(value1, value2)]).toEqual([index1, index2, original.isEqual(value1, value2)]);
    }));

    const circular1: any = {a: 1};
    circular1.self = circular1;
    const circular2: any = {a: 1};
    circular2.self = circular2;
    expect(toolkit.isEqual(circular1, circular2)).toEqual(original.isEqual(circular1, circular2));
});

test('Compare values with a customizer in the same way', () => {
    const customizer = (value1: any, value2: any) => typeof value1 === 'number' && typeof value2 === 'number' ? true : undefined;
    const pairs = [[1, 2], [[1, 2], [3, 4]], [[1], [1, 2]], [{a: 1}, {a: 2}], [{a: 'a'}, {a: 'b'}], [[callback], [callback]]];

    pairs.forEach(([value1, value2]) => {
        expect(toolkit.isEqualWith(value1, value2, customizer)).toEqual(original.isEqualWith(value1, value2, customizer));
    });
});

test.each(['clone', 'cloneDeep'] as const)('Copy values in the same way with "%s"', (name) => {
    createValues().filter((value) => typeof value !== 'function' && !(value instanceof Node)).forEach((value) => {
        const result = toolkit[name](value);
        const expectedResult = original[name](value);

        expect(result).toEqual(expectedResult);
        expect(result === value).toEqual(expectedResult === value);
        if (value && typeof value === 'object') {
            expect(Object.getPrototypeOf(result)).toBe(Object.getPrototypeOf(expectedResult));
        }
    });

    const example = new Example();
    expect(toolkit[name](example).list === example.list).toEqual(original[name](example).list === example.list);

    const nested = {callback, element, parent: null as any};
    nested.parent = nested;
    const copy = toolkit[name](nested);
    expect(copy.callback).toBe(callback);
    expect(copy.element).toBe(element);
    expect(copy.parent === copy).toEqual(original[name](nested).parent !== nested);
});

test('Copy values with a customizer in the same way', () => {
    const calls: Array<any> = [];
    const createCustomizer = (log: Array<any>) => (value: any, key?: PropertyKey) => {
        log.push([value, key]);

        return value instanceof Example || value === 1 ? value : undefined;
    };
    const originalCalls: Array<any> = [];
    const value = {a: [1, 2, {b: new Example()}], c: {d: element}};

    expect(toolkit.cloneDeepWith(value, createCustomizer(calls))).toEqual(original.cloneDeepWith(value, createCustomizer(originalCalls)));
    expect(calls.map(([item]) => item)).toEqual(originalCalls.map(([item]) => item));
});

test('Read and write paths in the same way', () => {
    const paths = ['a', 'a.b', 'a.b.c', 'a[0]', 'a[0].b', 'a["b"]', 'x.y.z', 'x[1].y', 'a.b.0', ['a', 'b'], ['a.b'], 0, 'a.b.c.d', 'constructor.x'];
    const createObjects = (): Array<any> => [{}, {a: 1}, {a: {b: {c: 1}}}, {a: [{b: 2}]}, {'a.b': 3}, {a: null}];

    paths.forEach((path) => {
        createObjects().forEach((object) => {
            expect(toolkit.get(object, path)).toEqual(original.get(object, path));
            expect(toolkit.get(object, path, 'default')).toEqual(original.get(object, path, 'default'));
        });
        createObjects().forEach((object, index) => {
            expect([path, toolkit.set(object, path, 5)]).toEqual([path, original.set(createObjects()[index], path, 5)]);
        });
    });
    expect(toolkit.get(undefined, 'a')).toEqual(undefined);
    expect(toolkit.get(null, 'a', 1)).toEqual(1);
});

test('Merge in the same way', () => {
    const createSources = (): Array<any> => [
        {}, null, undefined, {a: 1}, {a: undefined}, {a: {b: 1}}, {a: {c: [1, 2]}}, {a: {c: [3]}}, {a: [{b: 1}]}, {a: [{c: 1}, 2]}, {a: null},
        {a: new Example()}, {a: callback}, {a: 'text', b: element}, Object.create({inherited: {a: 1}}),
    ];

    const indexes = createSources().map((source, index) => index);

    indexes.forEach((index1) => indexes.forEach((index2) => {
        const run = (functions: any, name: string) => {
            const sources = createSources();

            return [index1, index2, functions[name]({z: 1}, sources[index1], sources[index2])];
        };

        expect(run(toolkit, 'merge')).toEqual(run(original, 'merge'));
        expect(run(toolkit, 'extend')).toEqual(run(original, 'extend'));
    }));
});

test('Pick and map properties in the same way', () => {
    const object = {a: 1, b: undefined, c: {d: 1}};

    [[], ['a'], ['a', 'x'], ['b', 'c']].forEach((keys) => {
        expect(toolkit.pick(object, keys)).toEqual(original.pick(object, keys));
    });
    expect(toolkit.pick(undefined, ['a'])).toEqual(original.pick(undefined as any, ['a']));
    expect(toolkit.mapValues(object, (value, key) => [value, key])).toEqual(original.mapValues(object, (value, key) => [value, key]));
});

test('Escape in the same way', () => {
    ['', 'a & b', '<a href="b">\'c\'</a>', '&amp;', '^$.*+?()[]{}|\\/-a', undefined, null, 5].forEach((text) => {
        expect(toolkit.escape(text)).toEqual(original.escape(text as any));
        expect(toolkit.escapeRegExp(text)).toEqual(original.escapeRegExp(text as any));
    });
});

describe('Timing', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    const createFunctions = (functions: any): {[name: string]: (callback: any) => any} => ({
        debounce: (callback) => functions.debounce(callback, 100),
        debounceImmediately: (callback) => functions.debounce(callback),
        debounceLeading: (callback) => functions.debounce(callback, 100, {leading: true}),
        debounceLeadingOnly: (callback) => functions.debounce(callback, 100, {leading: true, trailing: false}),
        debounceMaxWait: (callback) => functions.debounce(callback, 100, {maxWait: 150}),
        throttle: (callback) => functions.throttle(callback, 100),
        throttleImmediately: (callback) => functions.throttle(callback),
        throttleLeadingOnly: (callback) => functions.throttle(callback, 100, {trailing: false}),
        throttleTrailingOnly: (callback) => functions.throttle(callback, 100, {leading: false}),
    });

    test.each(Object.keys(createFunctions(toolkit)))('Call the callback at the same times with "%s"', (name) => {
        const run = (functions: any, seed: number) => {
            jest.setSystemTime(1000000);
            const log: Array<any> = [];
            const callback = createFunctions(functions)[name](function(this: any, value: number) {
                log.push([Date.now(), value, this?.name]);

                return value;
            });
            let state = seed;

            for (let i = 0; i < 60; i++) {
                state = (state * 1103515245 + 12345) % 2147483648;
                const action = state % 23;
                if (action === 0) {
                    callback.cancel();
                } else {
                    log.push(['call', callback.call({name: 'this'}, i)]);
                }
                jest.advanceTimersByTime([0, 10, 30, 60, 99, 100, 101, 250][(state >> 8) % 8]);
            }
            jest.runAllTimers();

            return log;
        };

        for (let seed = 1; seed <= 30; seed++) {
            expect([seed, run(toolkit, seed)]).toEqual([seed, run(original, seed)]);
        }
    });
});
