/**
 * The API and the behaviour of mobx-react 5 for React 19. mobx-react 9 can not be used for class components of
 * extensions: it throws for things that were allowed (shouldComponentUpdate, componentWillReact, "render" and
 * "componentDidMount" as class fields) and its props and state are not observable in computed values.
 *
 * "mobx-react" is an alias for this file.
 */
import {$mobx, _allowStateChanges, _getGlobalState, configure, createAtom, Reaction} from '@original/mobx';
import {
    forwardRef,
    memo,
    useContext,
    useImperativeHandle,
    useLayoutEffect,
    useReducer,
    useRef,
} from '@original/react';
import {createElement, LegacyContext} from './react';
import {_postpone, _runPostponed, unstable_batchedUpdates} from './react-dom';

// all reactions of a transaction render together and synchronously, unless a React event is handled
configure({reactionScheduler: unstable_batchedUpdates});

const hidden = (object: any, key: PropertyKey, value: any) =>
    Object.defineProperty(object, key, {configurable: true, enumerable: false, value, writable: true});

export const _isEqual = (a: any, b: any) => {
    if (Object.is(a, b)) {
        return true;
    }
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') {
        return false;
    }
    const keys = Object.keys(a);
    if (keys.length !== Object.keys(b).length) {
        return false;
    }
    // called for every rendering, so without a function for every property
    for (const key of keys) {
        if (!Object.is(a[key], b[key]) || !Object.prototype.hasOwnProperty.call(b, key)) {
            return false;
        }
    }

    return true;
};

/** The component whose props or state are assigned, which happens while React renders it. */
let assigned: any;

/** Everything that depends on props and state gets the new values at once, only components wait for the commit. */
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
export const _abandoned = new FinalizationRegistry<Store>((store) => store.dispose());

export interface Store {
    dispose: () => void,
    isOutdated: () => boolean,
    reaction?: Reaction,
    subscribe: (callback: () => void) => () => void,
    track: <T>(render: () => T) => T,
}

export const _createStore = (owner?: any): Store => {
    let version = {};
    let renderedVersion: any;
    // kept, because every rendering would create new functions
    let callback: any;
    let result: any;
    let errors: any;
    const run = () => {
        try {
            result = _allowStateChanges(false, callback);
        } catch (error) {
            errors = [error];
        }
    };
    let notify: (() => void) | undefined;
    const update = () => {
        // it could have been rendered since the update was requested
        notify && store.isOutdated() && notify();
    };
    const connect = () => {
        store.reaction = new Reaction('observer', () => {
            version = {};
            owner && owner === assigned || requestUpdate(update);
        });
    };
    const store: Store = {
        dispose() {
            notify = undefined;
            store.reaction!.dispose();
            store.reaction = undefined;
        },
        isOutdated: () => renderedVersion !== version,
        subscribe(callback) {
            _abandoned.unregister(store);
            notify = callback;
            if (!store.reaction) {
                // mounted again without rendering, the dependencies are unknown
                connect();
                version = {};
            }
            // children change observables while they are mounted
            store.isOutdated() && requestUpdate(update);

            return store.dispose;
        },
        track(render) {
            renderedVersion = version;
            if (isStatic) {
                return render();
            }
            callback = render;
            errors = undefined;
            store.reaction!.track(run);
            const value = result;
            // "_abandoned" holds the store, it must not hold the component
            callback = result = undefined;
            if (errors) {
                renderedVersion = undefined;
                throw errors[0];
            }

            return value;
        },
    };
    connect();

    return store;
};

const increment = (count: number) => count + 1;

/**
 * Returns the store and the function that subscribes it when the component is mounted, the caller decides about the
 * order of the effects. The optional owner is a component whose props are observable, see extendable.
 *
 * It does not use useSyncExternalStore, which subscribes too late for changes in componentDidMount. All updates are
 * synchronous anyway.
 */
export const _useStore = (owner?: unknown): [Store, () => void] => {
    /* eslint-disable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps -- a hook, "_" marks internal exports */
    const ref = useRef<Store>(null);
    const [, update] = useReducer(increment, 0);
    let store = ref.current!;
    if (!store || !store.reaction) {
        store = ref.current = _createStore(owner);
        _abandoned.register(ref, store, store);
    }

    return [store, () => useLayoutEffect(() => store.subscribe(update), [store])];
    /* eslint-enable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps */
};

export const useObserver = <T>(render: () => T, owner?: unknown): T => {
    const [store, useSubscription] = _useStore(typeof owner === 'object' ? owner : undefined);
    useSubscription();

    return store.track(render);
};

const observeFunction = (type: any) => {
    const isForwardRef = !!type.$$typeof;
    const render = isForwardRef ? type.render : type;
    // eslint-disable-next-line react-hooks/rules-of-hooks -- it is the component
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
    return this.state !== state || !_isEqual(this.props, props);
}

export interface Box {
    atom?: ReturnType<typeof createAtom>,
    value: any,
}

// the same constants for all components, engines are slow if every component has its own
const propsKey = Symbol();
const stateKey = Symbol();

/** @internal Holds the observable props or state of an instance, extendable keeps it to be faster. */
export const _getBox = (instance: any, name: 'props' | 'state'): Box => {
    const box = name === 'props' ? instance[propsKey] : instance[stateKey];
    if (box) {
        return box;
    }
    const newBox: Box = {atom: undefined, value: undefined};
    hidden(instance, name === 'props' ? propsKey : stateKey, newBox);

    return newBox;
};

/** @internal "isChanged" is passed if the caller has compared the value with the previous one already. */
export const _assign = (instance: any, box: Box, value: any, isChanged?: boolean) => {
    const {atom} = box;
    const shouldReport = atom && (isChanged === undefined ? !_isEqual(box.value, value) : isChanged);
    box.value = value;
    if (shouldReport) {
        const previous = assigned;
        assigned = instance;
        try {
            atom.reportChanged();
        } finally {
            assigned = previous;
        }
    }
};

/** @internal used by extendable */
export const _observableProperty = (target: any, name: 'props' | 'state') => {
    Object.defineProperty(target, name, {
        configurable: true,
        enumerable: true,
        get() {
            const box = _getBox(this, name);
            // most components never need the atom
            if (!box.atom && _getGlobalState().trackingDerivation) {
                box.atom = createAtom('reactive ' + name);
            }
            box.atom && box.atom.reportObserved();

            return box.value;
        },
        set(value) {
            _assign(this, _getBox(this, name), value);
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
    const observedRender = target.render = function(this: any) {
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
            reaction.reactComponent = this;
            // "this.render.$mobx" is the reaction in mobx-react 5, methods of subclasses must stay in charge
            if (this.render === observedRender) {
                this.render = () => observedRender.call(this);
                this.render.$mobx = this.render[$mobx] = reaction;
            }
        }
        reaction.isPending = false;

        return track(reaction, () => render.call(this));
    };
    type.isMobXReactObserver = true;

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
