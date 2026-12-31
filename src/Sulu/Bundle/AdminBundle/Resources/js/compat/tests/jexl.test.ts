import jexl, {Jexl} from '../jexl';

const originalJexl = jest.requireActual('@original/jexl');

function createInstances() {
    return [new Jexl(), new originalJexl.Jexl()].map((instance: any) => {
        instance.addTransforms({
            upper: (value) => String(value).toUpperCase(),
            join: (value, ...args) => [value, ...args].join('-'),
            fail: () => {
                throw new Error('failed');
            },
        });
        instance.addTransform('length', (value) => value.length);
        instance.addFunction('sum', (...args) => args.reduce((sum, arg) => sum + arg, 0));
        instance.addFunctions({now: () => 'now'});
        instance.addBinaryOp('AND', 10, (left, right) => left.eval().then((value) => value && right.eval()), true);
        instance.addBinaryOp('or', 10, (left, right) => left.eval().then((value) => value || right.eval()), true);
        instance.addBinaryOp('_=', 20, (left, right) => String(left).toLowerCase() === String(right).toLowerCase());
        instance.addBinaryOp('~~', 35, (left, right) => String(left) + '~' + right);
        instance.addUnaryOp('~', (right) => Math.floor(right));
        instance.addUnaryOp('not', (right) => !right);

        return instance;
    });
}

const [own, original] = createInstances();

const context = {
    a: 1,
    b: {c: 'text', d: [1, 2, 3], e: {f: null}},
    i: 1,
    list: [{n: 'x', v: 1, sub: [{k: 1}, {k: 2}]}, {n: 'y', v: 2, sub: []}, {n: 'z', v: 3}],
    n: null,
    s: 'foo',
    z: 0,
    __user: {roles: ['ADMIN', 'EDITOR']},
    größe: 5,
    имя: 'name',
    trueish: true,
    inner: 'in',
};

function run(getResult: () => any) {
    try {
        return {result: getResult()};
    } catch (error: any) {
        // the texts of the errors of jexl itself are the same, the ones of the browser depend on the names of variables
        return {error: error instanceof TypeError ? 'TypeError' : String(error).replace(/TypeError: .*/, 'TypeError')};
    }
}

function expectSame(expression: string) {
    expect({expression, ...run(() => own.evalSync(expression, context))})
        .toEqual({expression, ...run(() => original.evalSync(expression, context))});
}

const expressions = [
    '', ' ', '1', '-1', '.5', '1.5', '- 1', '--1', '1 - 1', '1 -1', '1-1', 'a-1', '(a)-1', '-a', '-', '1 -', '2 * -3',
    '"a"', '\'a\'', '"a\\"b"', '\'a\\\'b\'', '"a\\\\b\\\\c"', '-"a"', '"unfinished', 'true', 'false', 'trueish',
    'a + 1 * 2', '(a + 1) * 2', '2 ^ 3 ^ 2', '10 % 4 * 2', '7 // 2', '7 / 2', '1 + 2 - 3 + 4', '2 * 3 + 4 * 5',
    'a == 1 && b.c == "text"', 'n == 0 || s', 'z || n', 'z && a', 's && a', '!a', '!!a', '!a == false', '!(a == 1)',
    '!b.c', '!n && s', 'not a', 'not not z', '~1.5 + ~2.5', '~a.b', 'a AND s', 'z or s', 'z AND n or s', 's _= "FOO"',
    'a ~~ 2 + 3', '"foo" in s', '"o" in s', '2 in b.d', '"ADMIN" in __user.roles', '1 in n', '1 in inner', 'inner',
    'a ? 1 : 2', 'z ? 1 : 2', 'z ?: 2', 'a ?: 2', 'a ? z ? 1 : 2 : 3', 'z ? 1 : a ? 2 : 3', '(a ? 1 : 2) + 1',
    'a ? 1', 'a ? 1 :', 'a ? : 1', 'a ?', '{x: a ? 1 : 2, y: 2}', '[a ? 1 : 2, 3]', 'sum(a ? 1 : 2, 3)',
    's ? s|upper : 1',
    'b', 'b.c', 'b.d', 'b.d[1]', 'b.d[i]', 'b["c"]', 'b.e.f.g', 'b.x.y', 'x', 'x.y', 'x[0]', 'n.x', 'list.n',
    'list[1].n',
    'list[.v > 1]', 'list[.v > 1].n', 'list[.v > 1 && .n == "z"][0].v', 'list[.n == s]', 'list[.sub[.k > 1]]', 'b[.c]',
    'x[.c]', 'n[.a]', 'a[.a]', 'b[true]', 'b[false]', 'list[v]', '.a', '.a.b', '.b.c', '1 + .a', '!.a', 'b .c', 'b. c',
    '[]', '[1]', '[1, a, s]', '[1,]', '[,1]', '[1 2]', '[', ']', '[1', '[[1], [2]][1]', '[1][0]', '[{n: 1}].n',
    '{}', '{x: 1}', '{x: 1, y: {z: a}}', '{x: 1}.x', '{x: 1,}', '{x}', '{"x": 1}', '{x:}', '{', '{x: 1', '{x: 1}[0]',
    '(1', '(', ')', '()', '(1))', '((1))', '(b).c', '(b)[0]', '(list)[1]', 's|upper', 's|upper|length', 's|join(1, a)',
    's|join()', 's|join', 's|join(1)[0]', 's | upper.x', 's|unknown', 's|', 's|1', 's|fail', '1 + s|upper', '!s|length',
    's|upper + 1', '(1 + 2)|join(3)', '"x"|upper', '[1, 2]|length', 's|fail || 1', 'unknown()', 'sum()', 'sum(1)',
    'sum(1, 2, a)', 'sum(1, sum(2, 3)) * 2', 'now().length', 'sum(1)[0]', 'sum(', 'sum(1', 'sum(1,', 'b.c()',
    'now() ? 1 : 2',
    's|upper ? 1 : 2', '1 1', '1 a', 'a b', 'a.', 'a..b', 'a.1', 'a.b.', '1.a', '1..a', '+', '1 +', '+ 1', '1 + + 1',
    '#',
    'a # b', '$', 'größe', 'имя', 'имя == "name"', 'constructor', 'a.toString', 'toString', '__proto__', 'a\n==\t1',
    'a==1', 'a=1', 'a === 1', '1<2', '1<=2', '1>=2', '1>2', '1!=2', '"1" == 1', 'n == x', 'in', 'a in', 'AND', '1ANDa',
    '1 AND', '{AND: 1}', 'b.in', '5//2', '5///2', '~', 'not', 'nota', 'true ? "a" : "b"', '"a:b" == "a:b"', '1, 2',
];

test.each(expressions)('Evaluate %p like jexl', (expression) => {
    expectSame(expression);
});

test('Evaluate random expressions like jexl', () => {
    // a fixed sequence of pseudo random numbers, so that a failure can be repeated
    let seed = 1;
    const random = (limit: number) => {
        seed = seed * 48271 % 2147483647;
        return seed % limit;
    };
    const operands = [
        '1', '2.5', '"x"', 'a', 'b.c', 'b.d', 'list', '.v', 's', 'n', 'x', '(', '[', '{k:', 'sum(', '!', '-', 'true',
        'z',
    ];
    const operators = [
        '+', '-', '*', '==', '>', '&&', '||', 'in', 'AND', '^', '%', '?', ':', ')', ']', '}', ',', '.v', '[0]',
        '[.v > 1]',
        '|upper', '|join(1)', '|length', '|join(', '["c"]', '~~', '[', '.', ' ',
    ];

    for (let index = 0; index < 60000; index++) {
        let expression = '';
        for (let length = 1 + random(7); length > 0; length--) {
            expression += operands[random(operands.length)];
            if (random(8)) {
                expression += (random(2) ? ' ' : '') + operators[random(operators.length)] + (random(2) ? ' ' : '');
            }
        }
        expectSame(expression);
    }
});

test('Evaluate asynchronously like jexl', async() => {
    const values = {...context, p: Promise.resolve('promise')};
    for (const instance of [own, original]) {
        instance.addTransform('later', async(value) => 'later ' + value);
    }

    for (const expression of [
        ...expressions, 's|later', 's|later|upper', 'p', 'p|upper', '[p, a]', 'z || p', 'p && s|later == "later foo"',
    ]) {
        const [ownResult, originalResult] = await Promise.all([own, original].map((instance) => instance
            .eval(expression, values)
            .then((result) => ({result}), (error) => run(() => {
                throw error;
            }))
        ));
        expect({expression, ...ownResult}).toEqual({expression, ...originalResult});
    }
});

test('Offer the same methods as jexl', () => {
    for (const instance of createInstances()) {
        expect(instance.expr`a + ${1}`.evalSync({a: 1})).toBe(2);
        const {expr} = instance;
        expect(expr`a`.evalSync({a: 1})).toBe(1);

        const expression = instance.createExpression('a |new');
        expect(() => expression.evalSync()).toThrow('Transform new is not defined.');
        instance.addTransform('new', (value) => value * 2);
        expect(expression.evalSync({a: 2})).toBe(4);
        expect(instance.compile('a + 1').evalSync({a: 2})).toBe(3);
        expect(() => instance.compile('a +')).toThrow('Unexpected end of expression: a +');

        expect(instance.getTransform('new')(2)).toBe(4);
        expect(instance.getFunction('now')()).toBe('now');

        instance.removeOp('+');
        instance.removeOp('.');
        instance.removeOp('unknown');
        expect(() => instance.evalSync('1 + 1')).toThrow('Invalid expression token: +');
        expect(instance.evalSync('a.b', {a: {b: 1}})).toBe(1);
        expect(instance.evalSync('1', null)).toBe(1);
    }

    expect(jexl.Jexl).toBe(Jexl);
    expect(jexl).toBeInstanceOf(Jexl);
});
