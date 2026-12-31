/**
 * The API and the behaviour of mobx-react 5 for React 19. mobx-react 9 can not be used for class components of
 * extensions: it throws for things that were allowed (shouldComponentUpdate, componentWillReact, "render" and
 * "componentDidMount" as class fields) and its props and state are not observable in computed values.
 *
 * "mobx-react" is an alias for this file.
 */
import {_allowStateChanges, _getGlobalState, configure, createAtom, Reaction} from '@original/mobx';
import {
    forwardRef,
    memo,
    useContext,
    useImperativeHandle,
    useRef,
    useSyncExternalStore,
} from '@original/react';
import {createElement, LegacyContext} from './react';
import {_postpone, _runPostponed, unstable_batchedUpdates} from './react-dom';

// all reactions of a transaction render together and synchronously, unless a React event is handled
configure({reactionScheduler: unstable_batchedUpdates});

const hidden = (object: any, key: PropertyKey, value: any) =>
    Object.defineProperty(object, key, {configurable: true, enumerable: false, value, writable: true});

const isEqual = (a: any, b: any) => {
    if (Object.is(a, b)) {
        return true;
    }
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') {
        return false;
    }
    const keys = Object.keys(a);

    return keys.length === Object.keys(b).length
        && keys.every((key) => Object.prototype.hasOwnProperty.call(b, key) && Object.is(a[key], b[key]));
};

/** The component whose props or state are assigned, which happens while React renders it. */
let assigned: any;

/** Everything that depends on props and state gets the new values at once, only components have to wait for the commit. */
const requestUpdate = (update: () => void) => assigned ? _postpone(update) : update();

let isStatic = false;
export const isUsingStaticRendering = () => isStatic;
export const enableStaticRendering = (value: boolean) => {
    isStatic = value;
};
export {enableStaticRendering as useStaticRendering};

/** Executes the callback within the reaction. */
const track = (reaction: Reaction, callback: () => any) => {
    let result: any;
    let errors: any;
    reaction.track(() => {
        try {
            result = _allowStateChanges(false, callback);
        } catch (error) {
            errors = [error];
        }
    });
    if (errors) {
        throw errors[0];
    }

    return result;
};

// --- function components

// React does not tell when it drops a component which was never mounted
const abandoned = new FinalizationRegistry<Store>((store) => store.dispose());

interface Store {
    dispose: () => void,
    getSnapshot: () => unknown,
    reaction?: Reaction,
    rendered: () => void,
    subscribe: (callback: () => void) => () => void,
}

const createStore = (owner?: any): Store => {
    let version = {};
    let renderedVersion: any;
    let notify: (() => void) | undefined;
    const update = () => {
        // it could have been rendered since the update was requested
        notify && renderedVersion !== version && notify();
    };
    const store: Store = {
        dispose() {
            notify = undefined;
            store.reaction!.dispose();
            store.reaction = undefined;
        },
        getSnapshot: () => version,
        rendered() {
            renderedVersion = version;
        },
        subscribe(callback) {
            abandoned.unregister(store);
            notify = callback;
            if (!store.reaction) {
                // mounted again without rendering, the dependencies are unknown
                connect();
                version = {};
            }

            return store.dispose;
        },
    };
    const connect = () => {
        store.reaction = new Reaction('observer', () => {
            version = {};
            owner && owner === assigned || requestUpdate(update);
        });
    };
    connect();

    return store;
};

/** The optional owner is a component whose props are observable, see extendable. */
export const useObserver = <T>(render: () => T, owner?: unknown): T => {
    const ref = useRef<Store>(null);
    let store = ref.current!;
    if (!store || !store.reaction) {
        store = ref.current = createStore(typeof owner === 'object' ? owner : undefined);
        abandoned.register(ref, store, store);
    }
    useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
    store.rendered();

    return isStatic ? render() : track(store.reaction!, render);
};

const observeFunction = (type: any) => {
    const isForwardRef = !!type.$$typeof;
    const render = isForwardRef ? type.render : type;
    const component: any = (props: any, ref: any) => useObserver(() => render(props, ref));
    component.displayName = type.displayName || render.displayName || render.name;

    return copyStatics(type, memo(isForwardRef ? forwardRef(component) : component));
};

/** The statics of a component stay reachable at its wrapper. */
const copyStatics = (type: any, target: any) => {
    Object.getOwnPropertyNames(type).forEach((key) => {
        if (!/^(\$\$typeof|arguments|caller|compare|length|name|prototype|render|type)$/.test(key)) {
            Object.defineProperty(target, key, Object.getOwnPropertyDescriptor(type, key)!);
        }
    });

    return target;
};

export const Observer = observeFunction(({children, render}: any) => (children || render)());

// --- hooks into life cycle methods, which can be a method of the class or a function of the instance

const after = (target: any, name: string, callback: (this: any) => void) => {
    let method = target[name];
    const key = Symbol();
    Object.defineProperty(target, name, {
        configurable: true,
        get() {
            const original = this[key] || method;

            return function(this: any, ...args: any[]) {
                try {
                    original && original.apply(this, args);
                } finally {
                    callback.call(this);
                }
            };
        },
        set(value) {
            if (this === target) {
                method = value;
            } else {
                hidden(this, key, value);
            }
        },
    });
};

// --- class components

const reactionKey = Symbol();

function dispose(this: any) {
    const reaction = this[reactionKey];
    if (reaction) {
        reaction.dispose();
    }
}

function shouldComponentUpdate(this: any, props: any, state: any) {
    return this.state !== state || !isEqual(this.props, props);
}

/** @internal used by extendable */
export const _observableProperty = (target: any, name: string) => {
    const valueKey = Symbol();
    const atomKey = Symbol();
    const atom = (instance: any) =>
        instance[atomKey] || hidden(instance, atomKey, createAtom('reactive ' + name))[atomKey];

    Object.defineProperty(target, name, {
        configurable: true,
        enumerable: true,
        get() {
            atom(this).reportObserved();

            return this[valueKey];
        },
        set(value) {
            const isChanged = !isEqual(this[valueKey], value);
            hidden(this, valueKey, value);
            if (isChanged) {
                const previous = assigned;
                assigned = this;
                try {
                    atom(this).reportChanged();
                } finally {
                    assigned = previous;
                }
            }
        },
    });
};

const observeClass = (type: any) => {
    const target = type.prototype;
    const {render} = target;

    after(target, 'componentWillUnmount', dispose);
    after(target, 'componentDidUpdate', _runPostponed);
    if (!target.isPureReactComponent && !target.shouldComponentUpdate) {
        target.shouldComponentUpdate = shouldComponentUpdate;
    }
    _observableProperty(target, 'props');
    _observableProperty(target, 'state');
    target.render = function() {
        let reaction = this[reactionKey];
        // static, or "super.render()" of a component whose rendering is tracked already
        if (isStatic || reaction && _getGlobalState().trackingDerivation === reaction) {
            return render.call(this);
        }

        if (!reaction) {
            const update = () => {
                reaction.isPending && !reaction.isDisposed && this.forceUpdate();
            };
            reaction = new Reaction((type.displayName || type.name || 'Component') + '.render()', () => {
                if (!reaction.isPending) {
                    reaction.isPending = true;
                    this.componentWillReact && this.componentWillReact();
                    this === assigned || requestUpdate(update);
                }
            });
            hidden(this, reactionKey, reaction);
        }
        reaction.isPending = false;

        return track(reaction, () => render.call(this));
    };

    return type;
};

export function observer<T>(type: T): T;
export function observer(stores: string[], type?: any): any;
export function observer(type: any, component?: any): any {
    if (Array.isArray(type)) {
        return component ? inject(...type)(observer(component)) : (value: any) => observer(type, value);
    }

    return type.prototype && (type.prototype.render || type.prototype.isReactComponent)
        ? observeClass(type)
        : observeFunction(type);
}

const disposers = Symbol();

export function disposeOnUnmount(target: any, value: any): any {
    if (Array.isArray(value)) {
        return value.map((item) => disposeOnUnmount(target, item));
    }

    if (!Object.prototype.hasOwnProperty.call(target, disposers)) {
        const list: any[] = [];
        hidden(target, disposers, list);
        after(target, 'componentWillUnmount', function() {
            list.forEach((item) => {
                const disposer = typeof item === 'string' ? this[item] : item;
                disposer && disposer();
            });
        });
    }
    target[disposers].push(value);

    return typeof value === 'string' ? undefined : value;
}

// --- stores, which are passed down in the legacy context as in mobx-react 5

export const Provider = ({children, suppressChangedStoreWarning, ...stores}: any): any => {
    const context = useContext(LegacyContext);

    return createElement(
        LegacyContext.Provider,
        {value: {...context, mobxStores: {...context.mobxStores, ...stores}}},
        children
    );
};

export const inject = (...names: any[]) => (type: any): any => {
    const Injector: any = forwardRef((props: any, ref) => {
        const instance = useRef(null);
        const context = useContext(LegacyContext);
        const stores = context.mobxStores || {};
        useImperativeHandle(ref, () => ({
            get wrappedInstance() {
                return instance.current;
            },
        }));

        return useObserver(() => {
            const result = {...props};
            if (typeof names[0] === 'function') {
                Object.assign(result, names[0](stores, result, context));
            } else {
                names.forEach((name) => {
                    if (!(name in result)) {
                        if (!(name in stores)) {
                            throw new Error(
                                'MobX injector: Store \'' + name + '\' is not available! '
                                + 'Make sure it is provided by some Provider'
                            );
                        }
                        result[name] = stores[name];
                    }
                });
            }
            if (type.prototype && type.prototype.render) {
                result.ref = instance;
            }

            return createElement(type, result);
        });
    });

    copyStatics(type, Injector);
    Injector.defaultProps = undefined;
    Injector.displayName = 'inject-' + (type.displayName || type.name || 'Unknown');
    Injector.wrappedComponent = type;

    return Injector;
};

// --- React does not check prop types anymore

const checker: any = Object.assign(() => null, {isRequired: () => null});
const createChecker = () => checker;

export const PropTypes: any = {
    arrayOrObservableArray: checker,
    arrayOrObservableArrayOf: createChecker,
    objectOrObservableObject: checker,
    observableArray: checker,
    observableArrayOf: createChecker,
    observableMap: checker,
    observableObject: checker,
};
export {PropTypes as propTypes};

export const onError = () => () => {};
export const trackComponents = onError;
export const renderReporter = {on: onError};
export const componentByNodeRegistry = new WeakMap();
export {componentByNodeRegistry as componentByNodeRegistery};
