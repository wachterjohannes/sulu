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
 *   React needs the same hooks in every rendering, so a function that calls hooks (useDropzone, useRef, ...), directly
 *   or through a helper, must have the option "usesHooks: true". It is then called for every rendering.
 * - "ref" receives "self", so "ref.current.focus()" works.
 * - "class MyInput extends Input" is a class component: React asks the prototype for "isReactComponent", which answers
 *   differently for the component itself and for the prototypes of subclasses. "self" is the instance of the subclass,
 *   everything that the function reads from "self" can be overridden, and "super.render()" returns the component.
 */
import {Component, createElement, useImperativeHandle, useLayoutEffect, useRef} from '@original/react';
import {_setup} from './mobx';
import {_isEqual, _observableProperty, _useStore, useObserver} from './mobx-react';
import {_runPostponed} from './react-dom';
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

export const extendable = <
    P extends object,
    S extends object = any,
    T extends object = object,
    D extends Partial<P> = object,
>(
        render: (props: P, self: S & {props: P}) => ReactNode,
        {alwaysRenders, defaultProps, methods, setup, statics, usesHooks}: ExtendableOptions<P, S, T, D> = {}
    ): Extendable<P, S> & T & {defaultProps: D} => {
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

    const Core: any = function(this: any, props: any, context: any) {
        if (this instanceof Core) {
            (Component as any).call(this, props, context);
            _setup(this, proto, () => setup && setup(this));

            return;
        }

        const {ref} = props;
        if ('ref' in props) {
            props = {...props};
            delete props.ref;
        }
        /* eslint-disable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps --
           never called with "new" while React renders, and the effects of an instance stay the same */
        const {current} = useRef<any>({});
        const self = current.self || new Core(props);
        if (current.self) {
            self.props = props;
        } else {
            current.self = self;
            current.mount = self.componentDidMount !== Base.componentDidMount && (() => {
                self.componentDidMount();
            });
            current.unmount = self.componentWillUnmount !== Base.componentWillUnmount && (() => () => {
                self.componentWillUnmount();
            });
        }
        const [store, useSubscription] = _useStore(self);
        // like React.memo, which would be another component
        if (alwaysRenders || usesHooks || store.isOutdated() || !_isEqual(current.renderedProps, props)) {
            current.renderedProps = props;
            current.element = store.track(() => render(props, self));
            current.count = {};
        }

        useLayoutEffect(() => {
            const {mountedProps} = current;
            current.mountedProps = props;
            _runPostponed();
            mountedProps && self.componentDidUpdate(mountedProps, self.state, undefined);
        }, [current.count]);
        // React calls the methods of subclasses; refs are set after mounting and removed before unmounting
        // most components have none of them
        current.mount && useLayoutEffect(current.mount, [self]);
        useImperativeHandle(ref, () => self, [self]);
        current.unmount && useLayoutEffect(current.unmount, [self]);
        useSubscription();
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
