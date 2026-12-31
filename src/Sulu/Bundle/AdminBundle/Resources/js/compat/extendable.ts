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
 *         // the former methods, extensions can override and call them, componentDidMount, componentDidUpdate(prevProps)
 *         // and componentWillUnmount are called for the function component as well
 *         methods: {
 *             focus() {...},
 *         },
 *     });
 *
 * - "<Input />" is rendered as function component, observes like "observer" and skips rendering if no prop changed.
 * - "ref" receives "self", so "ref.current.focus()" works.
 * - "class MyInput extends Input" is a class component: React asks the prototype for "isReactComponent", which answers
 *   differently for the component itself and for the prototypes of subclasses. "self" is the instance of the subclass,
 *   everything that the function reads from "self" can be overridden, and "super.render()" returns the component.
 */
import {Component, createElement, memo, useImperativeHandle, useLayoutEffect, useRef} from '@original/react';
import type {ReactNode, Ref} from '@original/react';
import {_setup} from './mobx';
import {_observableProperty, useObserver} from './mobx-react';
import {_runPostponed} from './react-dom';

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
}

/** Extensions call these methods with "super". */
const Base = Object.assign(Object.create(Component.prototype), {
    componentDidMount() {},
    componentDidUpdate() {},
    componentWillUnmount() {},
});

export const extendable = <P extends object, S extends object = any, T extends object = object, D extends Partial<P> = object>(
    render: (props: P, self: S & {props: P}) => ReactNode,
    {defaultProps, methods, setup, statics}: ExtendableOptions<P, S, T, D> = {}
): Extendable<P, S> & T & {defaultProps: D} => {
    const Body: any = memo(({$self, $update, ...props}: any) => {
        const previous = useRef<any>(null);
        // React calls it for subclasses unless only the function rendered, because an observable changed
        useLayoutEffect(() => {
            _runPostponed();
            const {current} = previous;
            previous.current = {$update, props: $self.props};
            if (current && (!$update || $update === current.$update)) {
                $self.componentDidUpdate(current.props, $self.state);
            }
        });

        return useObserver(() => render(props, $self), $self);
    });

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
        const instance = useRef<any>(null);
        if (instance.current) {
            instance.current.props = props;
        } else {
            instance.current = new Core(props);
        }
        // React calls the methods of subclasses; refs are set after mounting and removed before unmounting
        useLayoutEffect(() => {
            instance.current.componentDidMount();
        }, []);
        useImperativeHandle(ref, () => instance.current, []);
        useLayoutEffect(() => () => instance.current.componentWillUnmount(), []);

        return createElement(Body, {...props, $self: instance.current});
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
    proto.isPureReactComponent = true;
    _observableProperty(proto, 'props');

    Core.displayName = Body.displayName = render.name;

    return Object.assign(Core, {defaultProps}, statics) as any;
};

export type GenericExtendable<F extends (...args: any[]) => ReactNode> = F & {displayName?: string, prototype: any};

/**
 * "extendable" for components with type parameters like "<Checkbox<number> />". TypeScript prefers the construct signature
 * of "Extendable" in JSX, which fixes the parameters to their constraints, so this type only has the call signature.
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
): C => class extends (type as any) {
        componentDidMount() {
            super.componentDidMount && super.componentDidMount();
            mount(this);
        }

        componentWillUnmount() {
            super.componentWillUnmount && super.componentWillUnmount();
            unmount(this);
        }
    } as any;
