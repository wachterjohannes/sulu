/* eslint-disable import/no-nodejs-modules, import/no-extraneous-dependencies -- reads the source of all components */
import {readFileSync} from 'fs';
import path from 'path';
import React from 'react';
import {act, render} from '@testing-library/react';
import {parse} from '@babel/parser';
import {globSync} from 'glob';
import {action, decorate, observable} from 'mobx';
import {observer} from 'mobx-react';
import {extendable} from '../extendable';
import alwaysRendering from './alwaysRenders.json';

const root = path.resolve(__dirname, '../../../../../../../..');

type Node = Record<string, any>;

const walk = (node: any, visit: (node: Node) => void) => {
    if (Array.isArray(node)) {
        node.forEach((child) => walk(child, visit));
    } else if (node && typeof node === 'object') {
        node.type && visit(node);
        Object.values(node).forEach((child) => walk(child, visit));
    }
};

const isFunction = (node?: Node) => !!node && /Function/.test(node.type);

/**
 * Returns the names of all components, of those which call hooks, but do not have the option "usesHooks", and of those
 * with the option "alwaysRenders".
 */
const analyze = (code: string) => {
    const {program} = parse(code, {plugins: ['decorators-legacy', 'jsx', 'typescript'], sourceType: 'module'});
    const functions: Record<string, Node> = {};
    const values: Record<string, Node> = {};
    walk(program, (node) => {
        if (node.type === 'FunctionDeclaration' && node.id) {
            functions[node.id.name] = node;
        } else if (node.type === 'VariableDeclarator' && node.init && node.id.type === 'Identifier') {
            (isFunction(node.init) ? functions : values)[node.id.name] = node.init;
        }
    });

    const callsHook = (node: Node, visited: Array<Node> = []): boolean => {
        let result = false;
        visited.push(node);
        walk(node, (child) => {
            if (child.type !== 'CallExpression') {
                return;
            }
            const {callee} = child;
            const name = callee.name || callee.property && callee.property.name || '';
            const helper = callee.type === 'Identifier' && functions[name];
            result = result || /^use([A-Z]|$)/.test(name)
                || !!helper && !visited.includes(helper) && callsHook(helper, visited);
        });

        return result;
    };

    const always: Array<string> = [];
    const components: Array<string> = [];
    const missing: Array<string> = [];
    walk(program, (node) => {
        if (node.type !== 'CallExpression' || !/^extendable(Generic)?$/.test(node.callee.name || '')) {
            return;
        }

        const [argument, options] = node.arguments;
        const component = argument.type === 'Identifier' ? functions[argument.name] : argument;
        const {properties = []} = (options && options.type === 'Identifier' ? values[options.name] : options) || {};
        const name = argument.name || component && component.id && component.id.name || 'line ' + node.loc.start.line;
        const hasFlag = (flag: string) =>
            properties.some(({key, value}: Node) => key && key.name === flag && value.value === true);
        components.push(name);
        hasFlag('alwaysRenders') && always.push(name);
        if (
            // an imported function can not be checked
            !isFunction(component)
            || callsHook(component) && !hasFlag('usesHooks')
        ) {
            missing.push(name);
        }
    });

    return {always, components, missing};
};

const analyzeCore = () => {
    const result: ReturnType<typeof analyze> = {always: [], components: [], missing: []};
    globSync(['src/Sulu/**/Resources/js/**/*.{ts,tsx}', 'packages/*/assets/js/**/*.{ts,tsx}'], {
        cwd: root,
        ignore: ['**/node_modules/**', '**/tests/**', '**/__mocks__/**'],
    }).forEach((file) => {
        const code = readFileSync(path.join(root, file), 'utf8');
        if (code.includes('extendable')) {
            const {always, components, missing} = analyze(code);
            result.always.push(...always.map((name) => file + ' ' + name));
            result.components.push(...components.map((name) => file + ' ' + name));
            result.missing.push(...missing.map((name) => file + ' ' + name));
        }
    });

    return result;
};

test('All components calling hooks should have the option "usesHooks"', () => {
    const {components, missing} = analyzeCore();
    expect(components.length).toBeGreaterThan(300);
    expect(missing).toEqual([]);
});

// These components were classes without observer in Sulu 3.0. They rendered with every rendering of their parent,
// extensions and the core itself (e.g. CKEditor5 in componentDidUpdate) rely on it. All others were observers or
// PureComponents.
test('The components that always rendered as classes should have the option "alwaysRenders"', () => {
    expect(analyzeCore().always.sort()).toEqual([...alwaysRendering].sort());
});

test.each([
    ['extendable(function A() { const ref = useRef(null); return ref.current; })', true],
    ['extendable(function A() { return React.useId(); }, {setup() {}})', true],
    ['extendable(() => use(Context), {usesHooks: false})', true],
    ['const useIt = () => 1; const load = () => useIt(); extendable(function A() { return load(); })', true],
    ['function load() { return useId(); } function A() { return load(); } extendableGeneric(A)', true],
    ['import A from "./A"; extendable(A)', true],
    ['extendable(function A() { return useId(); }, {usesHooks: true})', false],
    ['const options = {usesHooks: true}; extendable(function A() { return useId(); }, options)', false],
    ['extendable(function A(props, self) { return self.user(); })', false],
])('Missing flags should be found: %s', (code, expected) => {
    expect(analyze(code).missing.length > 0).toEqual(expected);
});

test('A component should not call its function again if nothing changed', () => {
    const renderA = jest.fn((props: {title: string}) => props.title);
    const A = extendable(renderA);
    const {container, rerender} = render(<A title="a" />);
    rerender(<A title="a" />);
    expect(renderA).toHaveBeenCalledTimes(1);

    rerender(<A title="b" />);
    expect(renderA).toHaveBeenCalledTimes(2);
    expect(container).toHaveTextContent('b');
});

test('A component with hooks should render with unchanged props', () => {
    const A = extendable(function A({title}: {title: string}) {
        const id = React.useId();
        const [count] = React.useState(1);

        return <p id={id}>{title}{count}</p>;
    }, {usesHooks: true});
    const {container, rerender} = render(<A title="a" />);
    rerender(<A title="a" />);
    rerender(<A title="b" />);
    expect(container).toHaveTextContent('b1');
});

describe('Rendering of the parent with equal props', () => {
    const create = (options: object) => {
        const calls: Array<string> = [];
        const Core: any = extendable(function Core({title}: {title: string}, self: any) {
            calls.push('render');

            return <p>{title}{self.value}</p>;
        }, {
            ...options,
            methods: {
                componentDidUpdate(prevProps: {title: string}) {
                    calls.push('update ' + prevProps.title);
                },
            },
            setup(self: any) {
                self.value = 1;
                self.change = action(() => {
                    self.value++;
                });
            },
        });
        decorate(Core, {value: observable});
        class Sub extends Core {}
        class Overriding extends Core {
            componentDidUpdate(...args: Array<any>) {
                super.componentDidUpdate(...args);
                calls.push('sub');
            }

            render() {
                return super.render();
            }
        }

        return {calls, types: {component: Core, observer: observer(class extends Core {} as any), Overriding, Sub}};
    };

    test.each([
        ['component', ''],
        ['Sub', ''],
        ['Overriding', 'sub'],
        ['observer', ''],
    ] as const)('should be skipped by default: %s', (name, extra) => {
        const {calls, types} = create({});
        const Type: any = types[name];
        const ref = React.createRef<any>();
        const {container, rerender} = render(<Type ref={ref} title="a" />);
        rerender(<Type ref={ref} title="a" />);
        expect(calls).toEqual(['render']);

        rerender(<Type ref={ref} title="b" />);
        const update = ['render', 'update a', extra].filter(Boolean);
        expect(calls).toEqual(['render', ...update]);

        act(() => ref.current.change());
        expect(container).toHaveTextContent('b2');
        expect(calls).toEqual(['render', ...update, ...update.map((call) => call.replace(' a', ' b'))]);
    });

    test.each([
        ['component', ''],
        ['Sub', ''],
        ['Overriding', 'sub'],
    ] as const)('should update components with alwaysRenders: %s', (name, extra) => {
        const {calls, types} = create({alwaysRenders: true});
        const Type: any = types[name];
        const ref = React.createRef<any>();
        const {container, rerender} = render(<Type ref={ref} title="a" />);
        const update = ['render', 'update a', extra].filter(Boolean);
        rerender(<Type ref={ref} title="a" />);
        expect(calls).toEqual(['render', ...update]);
        rerender(<Type ref={ref} title="a" />);
        expect(calls).toEqual(['render', ...update, ...update]);

        act(() => ref.current.change());
        expect(container).toHaveTextContent('a2');
        expect(calls).toEqual(['render', ...update, ...update, ...update]);
    });

    test('should be skipped for an observer extending a component with alwaysRenders', () => {
        const {calls, types} = create({alwaysRenders: true});
        const Type: any = types.observer;
        const {rerender} = render(<Type title="a" />);
        rerender(<Type title="a" />);
        expect(calls).toEqual(['render']);
    });
});

test('Observables changed while mounting should be rendered before anything else happens', async() => {
    const calls: Array<string> = [];
    const A: any = extendable(function A(props: object, self: any) {
        calls.push('render ' + self.value);

        return <p>{self.value}</p>;
    }, {
        methods: {
            componentDidMount() {
                calls.push('mount');
                (this as any).change();
                Promise.resolve().then(() => calls.push('microtask'));
            },
            componentDidUpdate() {
                calls.push('update');
            },
        },
        setup(self: any) {
            self.value = 1;
            self.change = action(() => {
                self.value = 2;
            });
        },
    });
    decorate(A, {value: observable});

    // without act of the testing library, which would execute delayed updates at once
    const environment = globalThis as any;
    const isActEnvironment = environment.IS_REACT_ACT_ENVIRONMENT;
    environment.IS_REACT_ACT_ENVIRONMENT = false;
    const {createRoot} = await import('react-dom/client');
    const container = document.createElement('div');
    const root = createRoot(container);
    try {
        root.render(<A />);
        await new Promise((resolve) => setTimeout(resolve, 100));
        expect(calls).toEqual(['render 1', 'mount', 'render 2', 'update', 'microtask']);
        expect(container).toHaveTextContent('2');
    } finally {
        root.unmount();
        environment.IS_REACT_ACT_ENVIRONMENT = isActEnvironment;
    }
});
