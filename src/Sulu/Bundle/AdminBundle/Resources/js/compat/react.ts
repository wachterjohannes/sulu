/**
 * React 19 with the parts of React 17 that extensions still use.
 *
 * "react" is an alias for this file, "@original/react" for the library.
 */
import * as React from '@original/react';

// @ts-ignore: the types of React use "export ="
export * from '@original/react';

type Dict = Record<PropertyKey, any>;

const original: any = (React as any).default || React;

/** Holds what React 17 passed down through getChildContext. */
export const LegacyContext = React.createContext<Dict>({});

// --- defaultProps

/**
 * Applies the default props of all kinds of components, as React 17 did when an element was created. Fresh props belong
 * to the caller and are changed, others are copied.
 */
export const applyDefaults = (type: any, props: any, isFresh?: boolean): any => {
    let result = props;
    for (; type && type.defaultProps || type && type.$$typeof && type.type; type = type.$$typeof && type.type) {
        for (const key in type.defaultProps) {
            if (!result || result[key] === undefined) {
                // one copy for all of them
                result = result === props && !isFresh ? {...props} : result;
                result[key] = type.defaultProps[key];
            }
        }
    }

    return result;
};

// --- string refs: the closest component above the referenced node gets the ref

const stringRef = (name: string) => {
    let owner: any;

    return (node: any) => {
        if (node) {
            let fiber = node._reactInternals || node[Object.keys(node).find((key) => /^__reactFiber/.test(key))!];
            do {
                fiber = fiber.return;
            } while (fiber && fiber.tag !== 1);
            owner = fiber && fiber.stateNode;
        }
        if (owner) {
            owner.refs = {...owner.refs, [name]: node};
        }
    };
};

// --- legacy context

const legacyTypes = new WeakMap<any, any>();

const applyLegacyContext = (type: any) => {
    if (!type || !type.contextTypes && !type.childContextTypes) {
        return type;
    }
    if (legacyTypes.has(type)) {
        return legacyTypes.get(type);
    }

    let result = type;
    const proto = type.prototype;
    if (proto && proto.isReactComponent) {
        if (type.contextTypes && !type.contextType) {
            type.contextType = LegacyContext;
        }
        if (type.childContextTypes) {
            const {render} = proto;
            proto.render = function() {
                const children = render.call(this);

                return createElement(LegacyContext.Consumer as any, null, ((context: Dict) => createElement(
                    LegacyContext.Provider,
                    {value: {...context, ...this.getChildContext()}},
                    children
                )) as any);
            };
        }
    } else if (typeof type === 'function') {
        // eslint-disable-next-line react-hooks/rules-of-hooks -- it is a component
        result = (props: any) => type(props, React.useContext(LegacyContext));
        result.displayName = type.displayName || type.name;
        result.defaultProps = type.defaultProps;
    }
    legacyTypes.set(type, result);

    return result;
};

const prepare = (type: any, props: any) =>
    props && typeof props.ref === 'string' ? {...props, ref: stringRef(props.ref)} : props;

export const createElement: typeof React.createElement = function(...args: any[]) {
    const [type, props] = args;
    args[0] = applyLegacyContext(type);
    args[1] = prepare(type, applyDefaults(type, props));

    return original.createElement.apply(null, args);
} as any;

/** The default value of a single prop, see applyDefaults. */
const getDefault = (type: any, key: string) => {
    for (; type; type = type.$$typeof && type.type) {
        const {defaultProps} = type;
        if (defaultProps && defaultProps[key] !== undefined) {
            return defaultProps[key];
        }
    }
};

export const cloneElement: typeof React.cloneElement = function(element: any, props: any, ...children: any[]) {
    let result = prepare(element.type, props);
    for (const key in props) {
        const value = props[key] === undefined ? getDefault(element.type, key) : undefined;
        if (value !== undefined) {
            result = result === props ? {...props} : result;
            result[key] = value;
        }
    }

    return children.length
        ? original.cloneElement(element, result, ...children)
        : original.cloneElement(element, result);
} as any;

export const createFactory = (type: any) => Object.assign((createElement as any).bind(null, type), {type});

export default {...original, cloneElement, createElement, createFactory} as typeof React;
