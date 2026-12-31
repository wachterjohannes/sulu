import IntlMessageFormat from 'intl-messageformat';
import MessageFormat from '../MessageFormat';

const locales = ['en', 'de', 'fr', 'nl', 'ar', 'pl', 'ja', 'pt-BR'];
const date = new Date('2024-03-09T17:05:07Z');
const element = {type: 'b'};
const values = {
    a: 1,
    b: 2.5,
    c: 1234567.891,
    d: date,
    e: element,
    f: false,
    n: null,
    s: 'text',
    t: true,
    u: undefined,
    z: 0,
    neg: -12.345,
    str: '4',
    x: (chunks: any) => ['[', ...chunks, ']'],
    y: (chunks: any) => ({children: chunks}),
    list: ['p', 'q'],
};

function run(Format: any, message: string, locale: string, parameters: any = values) {
    try {
        return {result: new Format(message, locale).format(parameters)};
    } catch (error: any) {
        // the texts of the errors in skeletons and of the errors of the browser are not compared
        return {error: /^SyntaxError: [A-Z_]+$|^Error: (The intl|Value for)/.test(error) ? String(error) : 'error'};
    }
}

function runOriginal(message: string, locale: string, parameters?: any) {
    const result = run(IntlMessageFormat, message, locale, parameters);
    if (result.error) {
        // the original keeps the position of its global regular expressions after an error in a skeleton
        run(IntlMessageFormat, '{a, number, ::.0 @}', locale);
    }

    return result;
}

function expectSame(message: string, usedLocales: Array<string> = ['en', 'de'], parameters: any = values) {
    for (const locale of usedLocales) {
        expect({message, locale, ...run(MessageFormat, message, locale, parameters)})
            .toEqual({message, locale, ...runOriginal(message, locale, parameters)});
    }
}

test.each([
    '',
    'Save',
    'A } brace',
    '{a} {b} {c} {d} {e} {f} {n} {s} {t} {u} {z}',
    '{list}',
    '{ s }',
    '{missing}',
    '{s} {e}{e} {s}{s}',
    'It\'s \'\'quoted\'\' \'{s}\' \'{\'\'}\'\'\' \'<b>\' \'#\' end\'',
    '\'{unclosed quote {s}',
    'a < b > c <1> </ <',
    '<x>bold {s}</x>, <y>object</y>',
    '<x>a<y>b</y></x >',
    '<x/> <s-9.é />',
    '<x>', '</x>', '<x>a</y>', '<x>a</>', '<x a>b</x>', '<x>}</x>', '<x>a</x', '<s>a</s>', '<q>a</q>',
    '{', '{}', '{ ', '{s', '{s ', '{s s}', '{s,', '{s, ', '{s,}', '{s,foo}', '{!}', '{s!}',
    '{a, number', '{a, number, ', '{a, number,}', '{a, number, \'}', '{a, number, a{b}}', '{a, number a}',
    '{a, number, ::}', '{a, date, ::}', '{a, time, :: }',
    '{a, plural}', '{a, plural,}', '{a, plural, one}', '{a, plural, one {a}}', '{a, plural, other {a}',
    '{a, plural, other {a} other {b}}', '{a, select, other {a} other {b}}', '{a, select, =1 {b} other {a}}',
    '{a, select}', '{a, select,}', '{a, select, x}', '{a, select, x {a}}',
    '{a, plural, = {a} other {b}}', '{a, plural, =99999999999999999999 {a} other {b}}',
    '{a, plural, offset {a} other {b}}', '{a, plural, offset:x other {b}}',
    '{a, plural, offset:99999999999999999999 other {b}}',
    '{s, select, text {T {s}} other {O}} {u, select, undefined{} other{x}} {f, select, false {F} other {O}}',
    '{s, select, text {# \'#\'} other {O}} {a, plural, other {# \'#\' <x>#</x> {s, select, other {#}}}}',
    '<x>{a, plural, one {<y>#</y>} other {</x>}}</x>',
    '{a, plural, one {</x>} other {b}}',
])('Format %p like intl-messageformat', (message) => {
    expectSame(message);
});

test('Format without values like intl-messageformat', () => {
    expectSame('text', ['en'], undefined);
    expectSame('text {a}', ['en'], undefined);
    expectSame('text {a}', ['en'], null);
});

test('Format plurals like intl-messageformat', () => {
    const message = '{a, plural, offset:1 =0 {none} =1 {me} zero {Z#} one {O#} two {T#} few {F#} many {M#} other {X#}} '
        + '{a, selectordinal, zero {Z#} one {O#} two {T#} few {F#} many {M#} other {X#}}';

    for (const a of [0, 1, 2, 3, 4, 5, 6, 11, 12, 21, 22, 23, 100, 1000000, 1.5, -1, '1', '7', 'x', null, undefined]) {
        expectSame(message, locales, {a});
    }
});

test('Format numbers, dates and times like intl-messageformat', () => {
    for (const style of ['', ', integer', ', currency', ', percent', ', unknown']) {
        for (const name of ['c', 'neg', 'str', 'z']) {
            expectSame('{' + name + ', number' + style + '}', locales);
        }
    }

    for (const style of ['', ', short', ', medium', ', long', ', full', ', unknown']) {
        expectSame('{d, date' + style + '} {d, time' + style + '}', locales);
    }
});

const numberTokens = [
    'percent', '%', '%x100', 'currency/EUR', 'currency', 'group-off', ',_', 'precision-integer', '.',
    'measure-unit/length-meter', 'unit/kilobyte', 'unit/kilometer-per-hour', 'unit', 'compact-short', 'K',
    'compact-long', 'KK', 'scientific', 'scientific/+!', 'scientific/sign-never/x', 'scientific/percent',
    'engineering', 'engineering/+?', 'notation-simple', 'unit-width-narrow', 'unit-width-short',
    'unit-width-full-name', 'unit-width-iso-code', 'scale/100', 'scale/0.5', 'scale', 'integer-width/*000',
    'integer-width/##00', 'integer-width/000', 'integer-width/*0/*0', 'integer-width', 'integer-width/+', '000', '0',
    '.00', '.00*', '.##', '.0##', '.*', '.00/w', '.00/@@@r', '.00/@##s', '.00/x', '.00/xs', '.00/w/w', '.0/r',
    '@@@', '@@+', '@@##', '@@@s', '@#r', '###', 'r', '+', '/x', 'x/', 'x', 'E0', 'EE00', 'E+!0', 'EE+?000', 'E', 'EE',
    'Ex', 'sign-auto', 'sign-accounting', '()', 'sign-always', '+!', 'sign-accounting-always', '()!',
    'sign-except-zero', '+?', 'sign-accounting-except-zero', '()?', 'sign-never', '+_', 'toString', '',
];

test('Format number skeletons like intl-messageformat', () => {
    for (const first of numberTokens) {
        for (const name of ['c', 'neg', 'z']) {
            expectSame('{' + name + ', number, ::' + first + '}', locales);
        }

        for (const second of numberTokens) {
            expectSame('{neg, number, :: ' + first + '  ' + second + ' }', ['en']);
        }
    }
});

test('Format date skeletons like intl-messageformat', () => {
    for (const letter of 'GyYurUqQMLwWdDFgEecabBhHKkjJCmsSAzZOvVxXlt') {
        for (let length = 1; length < 8; length++) {
            const field = letter.repeat(length);
            expectSame('{d, date, ::' + field + '}', ['en', 'de', 'ja']);
            expectSame('{d, time, ::y' + field + 'mm}', ['en', 'fr']);
        }
    }

    for (const skeleton of ['yMMMdjm', 'EEEEyMMMMdjjmmss', 'jjjmz', 'hhmma', 'y\'y\'MM', 'yMMMd \'Uhr\' Hm', 'dMj']) {
        expectSame('{d, date, ::' + skeleton + '}', locales);
    }
});

test('Format random messages like intl-messageformat', () => {
    // a fixed sequence of pseudo random numbers, so that a failure can be repeated
    let seed = 1;
    const random = (limit: number) => {
        seed = seed * 48271 % 2147483647;
        return seed % limit;
    };
    const tokens = [
        '{', '}', '{', '}', '<', '>', '</', '/>', '\'', '\'\'', '#', ',', ' ', '=1', 'a', 's', 'e', 'x', 'y',
        '{a}', '{s}', '{e}', '{a, plural,', '{s, select,', 'other {', 'one {', 'text {', '}}', '<x>', '</x>', '<y>',
        '</y>', '{c, number, ', '{d, date, ', 'offset:1', '::', '\u200e', 'é', '😀',
    ];

    for (let run = 0; run < 60000; run++) {
        let message = '';
        for (let length = 1 + random(12); length > 0; length--) {
            message += tokens[random(tokens.length)];
        }
        expectSame(message, ['en']);
    }
});

test('Throw for an invalid locale like intl-messageformat', () => {
    expect(() => new IntlMessageFormat('a', 'de_AT')).toThrow(RangeError);
    expect(() => new MessageFormat('a', 'de_AT')).toThrow(RangeError);
});
