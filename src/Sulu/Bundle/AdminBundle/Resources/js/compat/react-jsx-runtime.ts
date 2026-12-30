/**
 * The JSX runtime with support for defaultProps of function components, for elements that the core or extensions with
 * the automatic runtime create out of components which belong to an extension.
 */
import * as runtime from '@original/react/jsx-runtime';
import {applyDefaults} from './react';

export {Fragment} from '@original/react/jsx-runtime';

export const jsx: typeof runtime.jsx = (type: any, props, key) => runtime.jsx(type, applyDefaults(type, props), key);
export const jsxs: typeof runtime.jsxs = (type: any, props, key) => runtime.jsxs(type, applyDefaults(type, props), key);
