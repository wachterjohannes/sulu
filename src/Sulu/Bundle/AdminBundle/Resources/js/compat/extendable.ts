/**
 * Function components which extensions can still use like the class components they replace:
 *
 *     export default extendable(function Input(props, self) {
 *         return <input onChange={self.handleChange} value={props.value} />;
 *     }, {
 *         defaultProps: {type: 'text'},
 *         // the former constructor and class fields
 *         setup(self) {
 *             self.handleChange = (event) => self.props.onChange(event.currentTarget.value);
 *         },
 *         // the former methods, extensions can override and call them, the function component also calls
 *         // componentDidMount, componentDidUpdate(prevProps) and componentWillUnmount
 *         methods: {
 *             focus() {...},
 *         },
 *         // mandatory if the function itself calls hooks
 *         usesHooks: true,
 *     });
 *
 * - "<Input />" is rendered as function component, observes like "observer" and skips rendering if no prop changed.
 *   Classes that were neither an observer nor a PureComponent rendered, and called componentDidUpdate, whenever their
 *   parent rendered. They have the option "alwaysRenders: true".
 *   Set it when converting such a class. A new component leaves it out, unless it has to do something whenever
 *   its parent renders although its props are equal, e.g. compare something outside of React in componentDidUpdate or
 *   show data that is neither a prop nor observable. No test finds a new component where the option is missing.
 *   React needs the same hooks in every rendering, so a function that calls hooks (useDropzone, useRef, ...), directly
 *   or through a helper, must have the option "usesHooks: true". It is then called for every rendering.
 * - "ref" receives "self", so "ref.current.focus()" works.
 * - "class MyInput extends Input" is a class component: React asks the prototype for "isReactComponent", which answers
 *   differently for the component itself and for the prototypes of subclasses. "self" is the instance of the subclass,
 *   everything that the function reads from "self" can be overridden, and "super.render()" returns the component.
 */
import {Component, createElement, useLayoutEffect, useReducer, useRef} from '@original/react';
import {_setup} from './mobx';
import {
    _abandoned,
    _assign,
    _createStore,
    _getBox,
    _isEqual,
    _observableProperty,
    useObserver,
} from './mobx-react';
import {_findFiber, _hasPostponed, _runPostponed} from './react-dom';
import type {ReactNode, Ref} from '@original/react';

export interface Extendable<P, S> {
    (props: P & {ref?: Ref<S>}): ReactNode,
    new (props: P, context?: any): Component<P, any> & S,
    displayName?: string,
    prototype: any,
}

export interface ExtendableOptions<P, S, T, D> {
    defaultProps?: D,
    methods?: ThisType<S & {props: P}> & Record<string, any>,
    setup?: (self: S & {props: P}) => void,
    statics?: T,
    /** Renders with every rendering of the parent, even with equal props, like a class without observer. */
    alwaysRenders?: boolean,
    /** Mandatory if the function calls hooks, these components also render if no prop changed. */
    usesHooks?: boolean,
}

/** Extensions call these methods with "super". */
const Base = Object.assign(Object.create(Component.prototype), {
    componentDidMount() {},
    componentDidUpdate() {},
    componentWillUnmount() {},
});

const withoutRef = ({ref, ...props}: any) => props;

const noDependencies: [] = [];

const create = (): {current: any} => ({current: undefined});
const renew = ({current}: {current: any}) => ({current});

/** Creates what the function component keeps between its renderings. */
const initialize = (
    self: any,
    render: (props: any, self: any) => ReactNode,
    update: () => void,
    hasRef: boolean
) => {
    // of the attached ref
    let detach: any;
    let attached: any;
    let isMounted = false;
    let mountedProps: any;

    const release = () => {
        if (attached) {
            if (typeof attached === 'function') {
                // a function can return another one that is called instead
                typeof detach === 'function' ? detach() : attached(null);
            } else {
                attached.current = null;
            }
            attached = undefined;
        }
    };
    // before the effects of all components, and when it is unmounted
    const cleanup = () => {
        current.ref !== attached && release();
    };

    // all properties from the beginning, which is faster than adding them
    const current: any = {
        box: _getBox(self, 'props'),
        commit: undefined,
        commitOrMount: undefined,
        // always one entry, React warns if the number changes
        dependencies: [undefined],
        element: undefined,
        isUpdated: false,
        isUpdating: false,
        mount: undefined,
        props: undefined,
        ref: undefined,
        render: () => render(current.props, self),
        self,
        store: {},
        // decided once, because React needs the same hooks in every rendering
        usesCommit: hasRef || self.componentDidUpdate !== Base.componentDidUpdate,
    };
    // React calls the methods of subclasses; refs are set after mounting and updating, and removed before unmounting
    current.commit = () => {
        const {isUpdated, props, ref} = current;
        const previousProps = mountedProps;
        current.isUpdated = false;
        mountedProps = props;
        _runPostponed();
        if (!isMounted) {
            self.componentDidMount();
        } else if (isUpdated) {
            self.componentDidUpdate(previousProps, self.state, undefined);
        }
        if (ref && ref !== attached) {
            attached = ref;
            if (typeof ref === 'function') {
                detach = ref(self);
            } else {
                ref.current = self;
            }
        }
        if (!isMounted) {
            isMounted = true;
            current.store.subscribe(update);
        }

        return cleanup;
    };
    const unmount = () => {
        current.isUpdating = isMounted = false;
        release();
        self.componentWillUnmount();
        current.store.dispose();
    };
    current.mount = () => unmount;
    // both effects in one for components that have nothing to do after updates, "isUpdating" announces the exceptions
    current.commitOrMount = () => {
        current.isUpdating = false;
        current.commit();

        return cleanupOrUnmount;
    };
    const cleanupOrUnmount = () => {
        if (!current.isUpdating) {
            unmount();

            return;
        }
        cleanup();
        // unmounted, because React dropped the announced update after an error
        queueMicrotask(() => {
            current.isUpdating && unmount();
        });
    };

    return current;
};

export const extendable = <
    P extends object,
    S extends object = any,
    T extends object = object,
    D extends Partial<P> = object,
>(
        render: (props: P, self: S & {props: P}) => ReactNode,
        {alwaysRenders, defaultProps, methods, setup, statics, usesHooks}: ExtendableOptions<P, S, T, D> = {}
    ): Extendable<P, S> & T & {defaultProps: D} => {
    const isAlwaysRendering = alwaysRenders || usesHooks;
    // rendered by the render method of subclasses
    const Body: any = ({$self, $update, ...props}: any) => {
        const previous = useRef<any>(null);
        useLayoutEffect(() => {
            _runPostponed();
            const {current} = previous;
            previous.current = {$update, props: $self.props};
            // React calls it unless only this function rendered, because an observable changed
            if (current && $update === current.$update) {
                $self.componentDidUpdate(current.props, $self.state, undefined);
            }
        });

        return useObserver(() => render(props, $self), $self);
    };

    const Core: any = function(this: any, allProps: any, context: any) {
        if (this instanceof Core) {
            (Component as any).call(this, allProps, context);
            _setup(this, proto, () => setup && setup(this));

            return;
        }

        // Lists render thousands of components, so this uses few hooks and creates nothing that can be kept.
        // It is never called with "new" while React renders.
        /* eslint-disable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps -- see above */
        // the state is a new object for every update, it contains what is kept
        const [holder, update] = useReducer(renew, null, create);
        // "delete" would make the props slow
        const {ref} = allProps;
        const props = 'ref' in allProps ? withoutRef(allProps) : allProps;
        const current = holder.current || (holder.current = initialize(new Core(props), render, update, !!ref));
        const {self} = current;
        const isChanged = isAlwaysRendering ? undefined : !_isEqual(current.props, props);
        _assign(self, current.box, props, isChanged);
        if (!current.store.reaction) {
            current.store = _createStore(self);
            _abandoned.register(holder, current.store, current.store);
        }
        // like React.memo, which would be another component
        const isRendering = isAlwaysRendering || isChanged || current.store.isOutdated();
        if (isRendering) {
            current.props = props;
            current.element = current.store.track(current.render);
            current.isUpdated = true;
        }
        // React has nothing to do for most components after mounting, as for classes without componentDidUpdate
        if (
            isRendering && self.componentDidUpdate !== Base.componentDidUpdate
            || current.ref !== ref
            || _hasPostponed()
        ) {
            current.ref = ref;
            current.dependencies = [{}];
            current.isUpdating = true;
        }
        if (current.usesCommit) {
            useLayoutEffect(current.commit, current.dependencies);
            useLayoutEffect(current.mount, noDependencies);
        } else {
            useLayoutEffect(current.commitOrMount, current.dependencies);
        }
        /* eslint-enable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps */

        return current.element;
    };

    const proto = Core.prototype = Object.create(Base, {
        ...Object.getOwnPropertyDescriptors(methods || {}),
        constructor: {configurable: true, value: Core, writable: true},
        isReactComponent: {
            get() {
                return this !== proto && {};
            },
        },
    });
    // the render method of a class runs whenever the instance updates, overridden methods can depend on its state
    const renderBody = function(this: any) {
        return createElement(Body, {...this.props, $self: this, $update: {}});
    };
    // React warns about function components with a render method on their prototype
    Object.defineProperty(proto, 'render', {
        configurable: true,
        get() {
            return this !== proto ? renderBody : undefined;
        },
        set(value) {
            Object.defineProperty(this, 'render', {configurable: true, value, writable: true});
        },
    });
    // "findDOMNode(ref.current)" and extensions use it, React sets it for subclasses
    Object.defineProperty(proto, '_reactInternals', {
        configurable: true,
        get() {
            return this !== proto ? _findFiber(this) : undefined;
        },
        set(value) {
            Object.defineProperty(this, '_reactInternals', {configurable: true, value, writable: true});
        },
    });
    // skips subclasses without shouldComponentUpdate like the function component if no prop changed
    proto.isPureReactComponent = !alwaysRenders;
    _observableProperty(proto, 'props');

    Core.displayName = Body.displayName = render.name;

    return Object.assign(Core, {defaultProps}, statics) as any;
};

export type GenericExtendable<F extends (...args: any[]) => ReactNode> = F & {displayName?: string, prototype: any};

/**
 * "extendable" for components with type parameters like "<Checkbox<number> />". TypeScript prefers the construct
 * signature of "Extendable" in JSX, which fixes the parameters to their constraints,
 * so this type only has the call signature.
 */
export const extendableGeneric = extendable as unknown as <
    F extends (props: any, ...rest: any[]) => ReactNode,
    T extends object = object,
    D extends Partial<Parameters<F>[0]> = object,
>(
    render: F,
    options?: ExtendableOptions<Parameters<F>[0], any, T, D>
) => GenericExtendable<F> & T & {defaultProps: D};

/**
 * Adds behaviour to the mounting and unmounting of any component, "self" is its instance. This is the only class
 * component of the core, it is needed because the components of extensions are classes themselves.
 */
export const withLifecycle = <C>(
    type: C,
    {mount, unmount}: {mount: (self: any) => void, unmount: (self: any) => void}
): C => {
    class WithLifecycle extends (type as any) {
        componentDidMount() {
            super.componentDidMount && super.componentDidMount();
            mount(this);
        }

        componentWillUnmount() {
            super.componentWillUnmount && super.componentWillUnmount();
            unmount(this);
        }
    }

    return WithLifecycle as any;
};
