/**
 * Options for the TypeScript sources of the sulu bundles, used by jest and by the webpack.config.js. Extensions are
 * compiled with the babel configuration of the project they belong to.
 */
const createOptions = (resolve = (name) => name, envOptions = {}) => ({
    assumptions: {
        setPublicClassFields: true,
    },
    // presets are applied from last to first: fields without a value are types and have to be gone before the
    // decorators and class properties are compiled
    presets: [
        [resolve('@babel/preset-env'), envOptions],
        [resolve('@babel/preset-react'), {runtime: 'automatic'}],
        () => ({
            plugins: [
                require('./babel-plugin-mobx-decorators.js'),
                [resolve('@babel/plugin-proposal-decorators'), {legacy: true}],
                resolve('@babel/plugin-transform-class-properties'),
            ],
        }),
        resolve('@babel/preset-typescript'),
    ],
});

module.exports = createOptions(undefined, {targets: {node: 'current'}});
Object.defineProperty(module.exports, 'createOptions', {enumerable: false, value: createOptions});
