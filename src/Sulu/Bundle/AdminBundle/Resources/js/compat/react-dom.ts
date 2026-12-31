/**
 * React DOM 19 with the API and the synchronous updates of React DOM 17.
 *
 * "react-dom" and "react-dom/client" are aliases for this file, "@original/react-dom" for the library.
 */
// has to be the first statement: "react-dom/client" requires "react-dom" itself, and gets this file while it is loading
export * from '@original/react-dom';

import {Component, createElement, useLayoutEffect} from '@original/react';
import * as ReactDOM from '@original/react-dom';
import * as client from '@original/react-dom/client';
import {LegacyContext} from './react';

const original: any = (ReactDOM as any).default || ReactDOM;
const internals = original.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;

const errors: any[] = [];

const collectError = (error: any) => {
    errors.push(error);
    // nobody took the error, because React rendered on its own
    queueMicrotask(() => {
        const index = errors.indexOf(error);
        if (index >= 0) {
            errors.splice(index, 1);
            (window.reportError || console.error)(error); // eslint-disable-line no-console
        }
    });
};

const postponed = new Set<() => void>();

/** @internal Executes updates which came up while React was rendering. */
export const _hasPostponed = () => !!postponed.size;
export const _runPostponed = () => {
    if (postponed.size) {
        const updates = [...postponed];
        postponed.clear();
        unstable_batchedUpdates(() => updates.forEach((update) => update()));
    }
};

/**
 * @internal React must not be told to update a component while it renders another one. The commit executes the update
 * (see useObserver and observer), or afterwards if there is none.
 */
export const _postpone = (update: () => void) => {
    postponed.add(update);
    queueMicrotask(_runPostponed);
};

/** Does nothing while React renders or commits, updates which happen then are done at the end of the commit. */
const flush = () => {
    // true: React is rendering
    if (!internals.d.f()) {
        _runPostponed();
    }
    // errors of legacy roots are thrown at the place that caused the rendering
    if (errors.length) {
        throw errors.splice(0)[0];
    }
};

let depth = 0;

/** React 17 executed updates outside of its own event handlers immediately, and collected them within this function. */
export function unstable_batchedUpdates<A, R>(callback: (value: A) => R, value?: A): R {
    const priority = internals.p;
    // synchronous lane
    internals.p = 2;
    ++depth;
    try {
        return callback(value as A);
    } finally {
        internals.p = priority;
        if (!--depth) {
            flush();
        }
    }
}

const proto: any = Component.prototype;
['setState', 'forceUpdate'].forEach((method) => {
    const update = proto[method];
    proto[method] = function(...args: any[]) {
        unstable_batchedUpdates(() => update.apply(this, args));
    };
});

// --- events: updates of all handlers of an event are collected

const containers = new WeakSet<any>();

const createRootWithBatching = (create: () => client.Root, container: any): client.Root => {
    if (containers.has(container)) {
        return create();
    }

    containers.add(container);
    // React only registers its own listeners while the root is created
    container.addEventListener = function(type: string, listener: any, options: any) {
        EventTarget.prototype.addEventListener.call(this, type, function(this: any, event) {
            ++depth;
            try {
                return listener.call(this, event);
            } finally {
                if (!--depth) {
                    flush();
                }
            }
        }, options);
    };
    try {
        return create();
    } finally {
        delete container.addEventListener;
    }
};

const mountedRoots = new Set<any>();
const keepRoot = (root: any): client.Root => {
    const {unmount} = root;
    mountedRoots.add(root);
    root.unmount = () => {
        mountedRoots.delete(root);
        unmount.call(root);
    };

    return root;
};

export const createRoot: typeof client.createRoot = (container, options) =>
    keepRoot(createRootWithBatching(() => client.createRoot(container, options), container));

export const hydrateRoot: typeof client.hydrateRoot = (container, children, options) =>
    keepRoot(createRootWithBatching(() => client.hydrateRoot(container, children, options), container as any));

/** The instance of a class component, or "self" of a function component made with "extendable". */
const getFiberInstance = (fiber: any): any => {
    if (fiber.tag === 1) {
        return fiber.stateNode;
    }
    const state = fiber.tag === 0 && fiber.memoizedState && fiber.memoizedState.memoizedState;

    return state && state.current && state.current.self;
};

/** React does not know "self" of "extendable", so its fiber is searched, which is only done for old extensions. */
export const _findFiber = (self: any): any => {
    for (const root of mountedRoots) {
        const top = root._internalRoot.current;
        let fiber = top;
        while (fiber) {
            if (getFiberInstance(fiber) === self) {
                return fiber;
            }
            if (fiber.child) {
                fiber = fiber.child;
            } else {
                while (fiber !== top && !fiber.sibling) {
                    fiber = fiber.return;
                }
                fiber = fiber === top ? undefined : fiber.sibling;
            }
        }
    }
};

export const createPortal: typeof ReactDOM.createPortal = (children, container: any, key) => {
    if (container && container.nodeType && !containers.has(container)) {
        createRootWithBatching(() => client.createRoot(container), container);
        // it is no root, only the listeners are needed
        for (const property in container) {
            if (/^__reactContainer/.test(property)) {
                container[property] = null;
            }
        }
    }

    return original.createPortal(children, container, key);
};

// --- legacy roots

const roots = new WeakMap<any, any>();
/** Calls the callback of "render" during the commit, with the rendered component as context. */
const LegacyRoot = ({callback, element, root}: any) => {
    useLayoutEffect(() => {
        callback && callback.call(getInstance(root));
    });

    return element;
};

const getInstance = (root: any) => {
    const {child} = root.current._internalRoot.current;
    let fiber = child && child.child;
    if (fiber && fiber.type === LegacyContext) {
        fiber = fiber.child;
    }

    return fiber && (fiber.tag === 5 ? fiber.stateNode : getFiberInstance(fiber)) || null;
};

const legacyRender = (element: any, container: any, callback: any, hydrate?: boolean) => {
    let root = roots.get(container);
    const isUpdate = !!root;
    root = root || {};
    const children = createElement(LegacyRoot, {callback, element, root});

    if (isUpdate) {
        unstable_batchedUpdates(() => root.current.render(children));
    } else {
        const options = {onUncaughtError: collectError};
        const priority = internals.p;
        internals.p = 2;
        try {
            if (hydrate) {
                root.current = hydrateRoot(container, children, options);
            } else {
                root.current = createRoot(container, options);
                container.textContent = '';
                root.current.render(children);
            }
        } finally {
            internals.p = priority;
        }
        roots.set(container, root);
        // the first rendering was never batched
        flush();
    }

    return getInstance(root);
};

export const render = (element: any, container: any, callback?: () => void): any =>
    legacyRender(element, container, callback);

/** Passes the legacy context of the parent on, other contexts were not passed by React 17 either. */
export const unstable_renderSubtreeIntoContainer = (
    parent: any,
    element: any,
    container: any,
    callback?: () => void
): any => {
    let fiber = parent._reactInternals;
    while (fiber && fiber.type !== LegacyContext) {
        fiber = fiber.return;
    }

    return legacyRender(
        fiber ? createElement(LegacyContext.Provider, {value: fiber.memoizedProps.value}, element) : element,
        container,
        callback
    );
};

export const hydrate = (element: any, container: any, callback?: () => void): any =>
    legacyRender(element, container, callback, true);

export const unmountComponentAtNode = (container: any): boolean => {
    const root = roots.get(container);
    if (root) {
        roots.delete(container);
        root.current.unmount();
        flush();
    }

    return !!root;
};

// --- DOM nodes of components

/** The two versions of a fiber share their children, only the way down from the root is unambiguous. */
const currentFiber = (fiber: any): any => {
    if (!fiber.return) {
        return fiber.stateNode && fiber.stateNode.current;
    }
    let child = (currentFiber(fiber.return) || {}).child;
    while (child && child !== fiber && child !== fiber.alternate) {
        child = child.sibling;
    }

    return child;
};

const findHost = (fiber: any): any => {
    // element or text
    if (fiber.tag === 5 || fiber.tag === 6) {
        return fiber.stateNode;
    }
    // portals do not belong to the component
    for (let child = fiber.tag !== 4 && fiber.child; child; child = child.sibling) {
        const node = findHost(child);
        if (node) {
            return node;
        }
    }

    return null;
};

export const findDOMNode = (component: any): any => {
    if (!component || component.nodeType) {
        return component || null;
    }
    const fiber = component._reactInternals && currentFiber(component._reactInternals);
    if (!fiber) {
        throw new Error('Unable to find node on an unmounted component.');
    }

    return findHost(fiber);
};

export default {
    ...original,
    createPortal,
    createRoot,
    findDOMNode,
    hydrate,
    hydrateRoot,
    render,
    unmountComponentAtNode,
    unstable_batchedUpdates,
    unstable_renderSubtreeIntoContainer,
};
