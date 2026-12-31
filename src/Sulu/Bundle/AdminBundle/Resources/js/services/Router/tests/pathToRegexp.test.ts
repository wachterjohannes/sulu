import {compile, pathToRegexp as originalPathToRegexp} from 'path-to-regexp';
import {compilePath, getAttributeNames, pathToRegexp} from '../pathToRegexp';

function run(getResult: () => any) {
    try {
        return getResult();
    } catch (error: any) {
        return error.constructor.name;
    }
}

function expectSame(path: string, attributes: Array<Record<string, any>> = []) {
    const keys = [];
    const regexp = run(() => originalPathToRegexp(path, keys));

    expect([path, run(() => pathToRegexp(path))]).toEqual([path, regexp]);
    if (regexp instanceof RegExp) {
        expect([path, getAttributeNames(path)]).toEqual([path, keys.map(({name}) => String(name))]);
    }

    for (const values of attributes) {
        if (!(regexp instanceof RegExp)) {
            // some of these paths only fail as soon as they are matched
            continue;
        }

        const getText = (callback) => {
            try {
                return callback();
            } catch (error: any) {
                return error.message;
            }
        };
        expect([path, values, getText(() => compilePath(path, values))])
            .toEqual([path, values, getText(() => compile(path)(values))]);
    }
}

const attributes = [
    {},
    {id: 1, locale: 'en', type: 'a', 0: 'zero', 1: 'one'},
    {id: '', locale: 'de/at', type: 'c', 0: 12},
    {id: ['a', 'b'], locale: ['en'], type: ['a', 'c'], 0: ['x']},
    {id: [], locale: null, type: undefined, 0: true},
    {id: 'ä b', locale: 'EN', type: 'B', 0: '12'},
];

test.each([
    '', '/', '/webspaces/:webspace/pages/:locale/:id', '/:locale/:id?', '/:id+', '/:id*', '/:id/', ':id', ':id?',
    ':id+',
    '/:type(a|b)', '/:type(a|b)?', '/:type(a|b)*/x', '/(\\d+)', '/(\\d+)?/(.*)', '/:id(\\d+(?:\\.\\d+)?)',
    '/a.b/:id.:type',
    '{/:id}?', '{/:id}*', '/x{-:id-}+', '/x{-:id-}*/y', '{/x}?/y', '{:id}', '{(\\d)}y', '{a}{b}', '{}', '/a\\:b',
    '/a\\+:id',
    '/:id:type', '/:id-:type', '/x:id', '/x-:id', '/:id(', '/:id()', '/:id(?:a)', '/:id((a))', '/:', '/:-', '/a?',
    '/a+',
    '+', '{', '}', '/{a', '/{a}}', '/{:id:type}', '/a\\', '/a(b\\)c)', '/:id/#x', '/?x', '/:id_a/:x9', '/é/:id',
    '/:idé',
    '/collections/:locale/:id?/', '/a//:id',
])('Handle the path %p like path-to-regexp', (path) => {
    expectSame(path, attributes);
});

test('Handle random paths like path-to-regexp', () => {
    let seed = 1;
    const random = (limit: number) => {
        seed = seed * 48271 % 2147483647;
        return seed % limit;
    };
    const tokens = [
        '/', ':id', ':locale', ':type', '(a|b)', '(\\d+)', '?', '*', '+', '{', '}', '.', '-', 'x', '\\', '#', ':', '(',
        ')',
        '(?:', '{/:id}', '$', '|', '[',
    ];

    for (let run = 0; run < 40000; run++) {
        let path = '';
        for (let length = 1 + random(7); length > 0; length--) {
            path += tokens[random(tokens.length)];
        }
        expectSame(path, attributes);
    }
});
