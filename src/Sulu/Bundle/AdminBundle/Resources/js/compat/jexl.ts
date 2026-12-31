/**
 * The Javascript Expression Language with the API, the grammar and the results of the package jexl 2:
 * https://github.com/TomFrost/Jexl
 *
 * The bundles and all extensions have to use the same instance, because its transforms and operators are added to it.
 */
type Token = {raw: string, type: string, value: any};

type Grammar = {
    elements: Record<string, Record<string, any>>,
    functions: Record<string, (...args: Array<any>) => any>,
    transforms: Record<string, (...args: Array<any>) => any>,
};

type StateMap = Record<string, string>;

function createGrammar(): Grammar {
    const elements: Grammar['elements'] = {
        '.': {type: 'dot'},
        '[': {type: 'openBracket'},
        ']': {type: 'closeBracket'},
        '|': {type: 'pipe'},
        '{': {type: 'openCurl'},
        '}': {type: 'closeCurl'},
        ':': {type: 'colon'},
        ',': {type: 'comma'},
        '(': {type: 'openParen'},
        ')': {type: 'closeParen'},
        '?': {type: 'question'},
        '!': {type: 'unaryOp', precedence: Infinity, eval: (right) => !right},
    };

    const addOperator = (operator: string, precedence: number, evaluate: (left: any, right: any) => any) => {
        elements[operator] = {type: 'binaryOp', precedence, eval: evaluate};
    };

    addOperator('+', 30, (left, right) => left + right);
    addOperator('-', 30, (left, right) => left - right);
    addOperator('*', 40, (left, right) => left * right);
    addOperator('/', 40, (left, right) => left / right);
    addOperator('//', 40, (left, right) => Math.floor(left / right));
    addOperator('%', 50, (left, right) => left % right);
    addOperator('^', 50, (left, right) => Math.pow(left, right));
    addOperator('==', 20, (left, right) => left == right);
    addOperator('!=', 20, (left, right) => left != right);
    addOperator('>', 20, (left, right) => left > right);
    addOperator('>=', 20, (left, right) => left >= right);
    addOperator('<', 20, (left, right) => left < right);
    addOperator('<=', 20, (left, right) => left <= right);
    addOperator('in', 20, (left, right) => typeof right === 'string'
        ? right.indexOf(left) !== -1
        : Array.isArray(right) && right.some((element) => element === left)
    );

    elements['&&'] = {
        type: 'binaryOp',
        precedence: 10,
        evalOnDemand: (left, right) => left.eval().then((leftValue) => leftValue && right.eval()),
    };
    elements['||'] = {
        type: 'binaryOp',
        precedence: 10,
        evalOnDemand: (left, right) => left.eval().then((leftValue) => leftValue || right.eval()),
    };

    return {elements, functions: {}, transforms: {}};
}

const identifierStart = 'a-zA-Zа-яА-Я_\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u00ff$';
const identifier = '[' + identifierStart + '][' + identifierStart + '0-9]*';
const number = '[0-9]*\\.[0-9]+|[0-9]+';
const identifierRegExp = new RegExp('^' + identifier + '$');
const numberRegExp = new RegExp('^-?(?:' + number + ')$');

// a "-" after one of these tokens belongs to the number behind it
const tokensBeforeNegative = ['binaryOp', 'unaryOp', 'openParen', 'openBracket', 'question', 'colon'];

function createToken({elements}: Grammar, raw: string): Token {
    if (/^["']/.test(raw)) {
        const value = raw.slice(1, -1).replaceAll('\\' + raw[0], raw[0]).replace('\\\\', '\\');

        return {type: 'literal', value, raw};
    }

    if (numberRegExp.test(raw)) {
        return {type: 'literal', value: parseFloat(raw), raw};
    }

    if (raw === 'true' || raw === 'false') {
        return {type: 'literal', value: raw === 'true', raw};
    }

    if (elements[raw]) {
        return {type: elements[raw].type, value: raw, raw};
    }

    if (identifierRegExp.test(raw)) {
        return {type: 'identifier', value: raw, raw};
    }

    throw new Error('Invalid expression token: ' + raw);
}

function tokenize(grammar: Grammar, expression: string): Array<Token> {
    const operators = Object.keys(grammar.elements)
        .sort((a, b) => b.length - a.length)
        .map((operator) => {
            const pattern = operator.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

            return identifierRegExp.test(pattern) ? '\\b' + pattern + '\\b' : pattern;
        });

    const splitRegExp = new RegExp('(' + [
        '\'(?:\\\\\'|[^\'])*\'',
        '"(?:\\\\"|[^"])*"',
        '\\s+',
        '\\btrue\\b',
        '\\bfalse\\b',
        ...operators,
        identifier,
        number,
    ].join('|') + ')');

    const tokens: Array<Token> = [];
    let sign = '';

    for (const element of expression.split(splitRegExp).filter(Boolean)) {
        const lastToken = tokens[tokens.length - 1];

        if (!element.trim()) {
            if (lastToken) {
                lastToken.raw += element;
            }
        } else if (element === '-' && (!lastToken || tokensBeforeNegative.includes(lastToken.type))) {
            sign = '-';
        } else {
            tokens.push(createToken(grammar, sign + element));
            sign = '';
        }
    }

    if (sign) {
        tokens.push(createToken(grammar, sign));
    }

    return tokens;
}

const operatorStates: StateMap = {binaryOp: 'expectOperand', dot: 'traverse', pipe: 'expectTransform'};

// the tokens which are allowed in a state and the state they lead to
const tokenStates: Record<string, StateMap> = {
    expectOperand: {
        literal: 'expectOperator',
        identifier: 'identifier',
        unaryOp: 'expectOperand',
        openParen: 'group',
        openCurl: 'expectObjectKey',
        dot: 'traverse',
        openBracket: 'arrayValue',
    },
    expectOperator: {...operatorStates, question: 'consequent'},
    expectTransform: {identifier: 'transform'},
    expectObjectKey: {identifier: 'expectColon', closeCurl: 'expectOperator'},
    expectColon: {colon: 'objectValue'},
    transform: {...operatorStates, openParen: 'argument', openBracket: 'filter'},
    afterArguments: {...operatorStates, openBracket: 'filter'},
    identifier: {...operatorStates, openBracket: 'filter', openParen: 'argument', question: 'consequent'},
    traverse: {identifier: 'identifier'},
};

// these states contain an own expression, which ends with one of these tokens
const expressionStates: Record<string, StateMap | undefined> = {
    filter: {closeBracket: 'identifier'},
    group: {closeParen: 'expectOperator'},
    argument: {comma: 'argument', closeParen: 'afterArguments'},
    objectValue: {comma: 'expectObjectKey', closeCurl: 'expectOperator'},
    arrayValue: {comma: 'arrayValue', closeBracket: 'expectOperator'},
    consequent: {colon: 'alternate'},
    alternate: undefined, // ends together with the expression around it
};

const finalStates = ['expectOperator', 'transform', 'afterArguments', 'identifier', 'alternate'];

/**
 * A state machine, which adds one token after another to the syntax tree. The cursor is the node added last.
 */
class Parser {
    grammar: Grammar;
    expression: string;
    endStates: StateMap;
    state = 'expectOperand';
    tree: any = null;
    cursor: any;
    subParser: Parser | null | undefined;
    stopsWithParent = false;
    isRelative = false;
    isNextRelative = false;
    isNextProperty = false;
    objectKey: string;

    constructor(grammar: Grammar, expression: string = '', endStates: StateMap = {}) {
        this.grammar = grammar;
        this.expression = expression;
        this.endStates = endStates;
    }

    addToken(token: Token): string | undefined {
        const {expression, state} = this;
        this.expression += token.raw;

        if (state in expressionStates) {
            if (!this.subParser) {
                const endStates = expressionStates[state];
                this.stopsWithParent = this.stopsWithParent || !endStates;
                this.subParser = new Parser(this.grammar, expression, endStates || this.endStates);
            }

            const nextState = this.subParser.addToken(token);
            if (nextState) {
                this.endSubExpression();

                if (this.stopsWithParent) {
                    return nextState;
                }

                this.state = nextState;
            }

            return;
        }

        const nextState = tokenStates[state][token.type];
        if (nextState) {
            this.handleToken(token);
            this.state = nextState;

            return;
        }

        if (this.endStates[token.type]) {
            return this.endStates[token.type];
        }

        throw new Error(
            'Token ' + token.raw + ' (' + token.type + ') unexpected in expression: ' + this.expression
        );
    }

    complete() {
        if (this.cursor && !finalStates.includes(this.state)) {
            throw new Error('Unexpected end of expression: ' + this.expression);
        }

        if (this.subParser) {
            this.endSubExpression();
        }

        return this.cursor ? this.tree : null;
    }

    handleToken({type, value}: Token) {
        const {cursor, grammar: {elements}, state} = this;

        switch (type) {
            case 'literal':
                this.placeAtCursor({type: 'literal', value});
                break;
            case 'unaryOp':
                this.placeAtCursor({type: 'unary', operator: value});
                break;
            case 'openCurl':
                this.placeAtCursor({type: 'object', value: {}});
                break;
            case 'openBracket':
                if (state === 'expectOperand') {
                    this.placeAtCursor({type: 'array', value: []});
                }
                break;
            case 'openParen':
                if (state === 'identifier') {
                    this.placeBeforeCursor({type: 'function', name: cursor.value, args: []});
                }
                break;
            case 'question':
                this.tree = this.cursor = {type: 'conditional', test: this.tree};
                break;
            case 'dot':
                this.isNextProperty = cursor && cursor.type !== 'unary' && (cursor.type !== 'binary' || cursor.right);
                this.isNextRelative = !this.isNextProperty;
                this.isRelative = this.isRelative || this.isNextRelative;
                break;
            case 'identifier':
                if (state === 'expectTransform') {
                    this.placeBeforeCursor({type: 'transform', name: value, args: [cursor]});
                } else if (state === 'expectObjectKey') {
                    this.objectKey = value;
                } else if (this.isNextProperty) {
                    this.placeBeforeCursor({type: 'identifier', value, from: cursor});
                    this.isNextProperty = false;
                } else {
                    this.placeAtCursor({type: 'identifier', value, relative: this.isNextRelative});
                    this.isNextRelative = false;
                }
                break;
            case 'binaryOp': {
                const precedence = elements[value].precedence || 0;
                let left = cursor;
                while (left.parent?.operator && elements[left.parent.operator].precedence >= precedence) {
                    left = left.parent;
                }

                const node = {type: 'binary', operator: value, left};
                this.cursor = left.parent;
                left.parent = node;
                this.placeAtCursor(node);
            }
        }
    }

    endSubExpression() {
        const {cursor, state} = this;
        const parser = this.subParser as Parser;
        const tree = parser.complete();

        switch (state) {
            case 'filter':
                this.placeBeforeCursor({type: 'filter', filter: tree, relative: parser.isRelative, subject: cursor});
                break;
            case 'group':
                this.placeAtCursor(tree);
                break;
            case 'argument':
                if (tree) {
                    cursor.args.push(tree);
                }
                break;
            case 'arrayValue':
                if (tree) {
                    cursor.value.push(tree);
                }
                break;
            case 'objectValue':
                cursor.value[this.objectKey] = tree;
                break;
            default:
                cursor[state] = tree;
        }

        this.subParser = null;
    }

    placeAtCursor(node: any) {
        if (this.cursor) {
            this.cursor.right = node;
            node.parent = this.cursor;
        } else {
            this.tree = node;
        }

        this.cursor = node;
    }

    placeBeforeCursor(node: any) {
        this.cursor = this.cursor.parent;
        this.placeAtCursor(node);
    }
}

/**
 * Has the parts of the interface of a promise which operators use, but calls everything immediately.
 */
class PromiseSync {
    value: any;
    error: any;

    static resolve(value?: any) {
        const promise = new PromiseSync();
        promise.settle(() => value);

        return promise;
    }

    static all(values: Array<any>) {
        return PromiseSync.resolve(values.map((value) => {
            if (value instanceof PromiseSync) {
                if (value.error) {
                    throw Error(value.error);
                }

                return value.value;
            }

            return value;
        }));
    }

    settle(getValue: () => any) {
        try {
            const value = getValue();
            const isPromise = value instanceof PromiseSync;
            this.value = isPromise ? value.value : value;
            this.error = isPromise ? value.error : undefined;
        } catch (error) {
            this.value = undefined;
            this.error = error;
        }
    }

    then(onResolve: (value: any) => any, onReject?: (error: any) => any) {
        if (!this.error) {
            this.settle(() => onResolve(this.value));
        }

        return onReject ? this.catch(onReject) : this;
    }

    catch(onReject: (error: any) => any) {
        if (this.error) {
            this.settle(() => onReject(this.error));
        }

        return this;
    }
}

class Evaluator {
    grammar: Grammar;
    context: any;
    relativeContext: any;
    promise: any;

    constructor(grammar: Grammar, promise: any, context: any, relativeContext?: any) {
        this.grammar = grammar;
        this.promise = promise;
        this.context = context || {};
        this.relativeContext = relativeContext || this.context;
    }

    evaluate(node: any): any {
        return this.promise.resolve().then(() => this.evaluateNode(node));
    }

    evaluateAll(nodes: Array<any>): any {
        return this.promise.all(nodes.map((node) => this.evaluate(node)));
    }

    evaluateNode(node: any): any {
        const {elements, functions, transforms} = this.grammar;

        switch (node.type) {
            case 'literal':
                return node.value;
            case 'array':
                return this.evaluateAll(node.value);
            case 'object': {
                const keys = Object.keys(node.value);

                return this.evaluateAll(Object.values(node.value)).then((values) => {
                    const result = {};
                    keys.forEach((key, index) => result[key] = values[index]);

                    return result;
                });
            }
            case 'identifier':
                if (!node.from) {
                    return (node.relative ? this.relativeContext : this.context)[node.value];
                }

                return this.evaluate(node.from).then((value) => {
                    if (value === undefined || value === null) {
                        return undefined;
                    }

                    return (Array.isArray(value) ? value[0] : value)[node.value];
                });
            case 'unary':
                return this.evaluate(node.right).then((right) => elements[node.operator].eval(right));
            case 'binary': {
                const operator = elements[node.operator];
                if (operator.evalOnDemand) {
                    return operator.evalOnDemand(
                        {eval: () => this.evaluate(node.left)},
                        {eval: () => this.evaluate(node.right)}
                    );
                }

                return this.evaluateAll([node.left, node.right]).then(([left, right]) => operator.eval(left, right));
            }
            case 'conditional':
                return this.evaluate(node.test).then((test) => {
                    if (test) {
                        return node.consequent ? this.evaluate(node.consequent) : test;
                    }

                    return this.evaluate(node.alternate);
                });
            case 'filter':
                return this.evaluate(node.subject)
                    .then((subject) => node.relative
                        ? this.filterRelative(subject, node.filter)
                        : this.evaluate(node.filter).then((filter) => {
                            if (typeof filter === 'boolean') {
                                return filter ? subject : undefined;
                            }

                            return subject[filter];
                        })
                    );
            default: {
                const isFunction = node.type === 'function';
                const callback = (isFunction ? functions : transforms)[node.name];
                if (!callback) {
                    throw new Error(
                        (isFunction ? 'Jexl Function ' : 'Transform ') + node.name + ' is not defined.'
                    );
                }

                return this.evaluateAll(node.args).then((args) => callback(...args));
            }
        }
    }

    filterRelative(subject: any, filter: any): any {
        const subjects = Array.isArray(subject) ? subject : subject === undefined ? [] : [subject];

        return this.promise
            .all(subjects.map(
                (item) => new Evaluator(this.grammar, this.promise, this.context, item).evaluate(filter)
            ))
            .then((results) => subjects.filter((item, index) => results[index]));
    }
}

class Expression {
    _grammar: Grammar;
    _exprStr: string;
    _ast: any = null;

    constructor(grammar: Grammar, expression: string) {
        this._grammar = grammar;
        this._exprStr = expression;
    }

    compile() {
        const parser = new Parser(this._grammar);
        tokenize(this._grammar, this._exprStr).forEach((token) => parser.addToken(token));
        this._ast = parser.complete();

        return this;
    }

    eval(context: any = {}): Promise<any> {
        return this._eval(context, Promise);
    }

    evalSync(context: any = {}): any {
        const {error, value} = this._eval(context, PromiseSync);
        if (error) {
            throw error;
        }

        return value;
    }

    _eval(context: any, promise: any): any {
        return promise.resolve().then(() => {
            if (!this._ast) {
                this.compile();
            }

            return new Evaluator(this._grammar, promise, context).evaluate(this._ast);
        });
    }
}

class Jexl {
    Jexl: typeof Jexl;
    _grammar = createGrammar();

    constructor() {
        this.expr = this.expr.bind(this);
    }

    addBinaryOp(
        operator: string,
        precedence: number,
        callback: (left: any, right: any) => any,
        manualEval: boolean = false
    ) {
        this._grammar.elements[operator] = {
            type: 'binaryOp',
            precedence,
            [manualEval ? 'evalOnDemand' : 'eval']: callback,
        };
    }

    addUnaryOp(operator: string, callback: (right: any) => any) {
        this._grammar.elements[operator] = {type: 'unaryOp', weight: Infinity, eval: callback};
    }

    removeOp(operator: string) {
        if (/^(bi|u)naryOp$/.test(this._grammar.elements[operator]?.type)) {
            delete this._grammar.elements[operator];
        }
    }

    addFunction(name: string, callback: (...args: Array<any>) => any) {
        this._grammar.functions[name] = callback;
    }

    addFunctions(functions: Record<string, (...args: Array<any>) => any>) {
        Object.assign(this._grammar.functions, functions);
    }

    getFunction(name: string) {
        return this._grammar.functions[name];
    }

    addTransform(name: string, callback: (value: any, ...args: Array<any>) => any) {
        this._grammar.transforms[name] = callback;
    }

    addTransforms(transforms: Record<string, (value: any, ...args: Array<any>) => any>) {
        Object.assign(this._grammar.transforms, transforms);
    }

    getTransform(name: string) {
        return this._grammar.transforms[name];
    }

    createExpression(expression: string) {
        return new Expression(this._grammar, expression);
    }

    compile(expression: string) {
        return this.createExpression(expression).compile();
    }

    eval(expression: string, context: any = {}): Promise<any> {
        return this.createExpression(expression).eval(context);
    }

    evalSync(expression: string, context: any = {}): any {
        return this.createExpression(expression).evalSync(context);
    }

    expr(texts: ReadonlyArray<string>, ...values: Array<any>) {
        return this.createExpression(String.raw({raw: texts}, ...values));
    }
}

const jexl = new Jexl();
jexl.Jexl = Jexl;

export {Jexl};
export default jexl;
