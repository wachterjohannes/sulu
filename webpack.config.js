/* eslint-disable import/no-nodejs-modules */
/* eslint-disable import/no-dynamic-require */
const fs = require('fs');
const path = require('path');
const {createHash} = require('crypto');
const {createOptions: createBabelOptions} = require('./babel.config.js');

module.exports = (env, argv) => {
    env = env ? env : {};
    argv = argv ? argv : {};

    const outputPath = env && env.output_path ? env.output_path : path.join('build', 'admin');

    const projectRootPath = env && env.project_root_path ? env.project_root_path : __dirname;
    const nodeModulesPath = env && env.node_modules_path
        ? env.node_modules_path
        : path.resolve(projectRootPath, 'node_modules');

    let publicDir = 'public';
    const composerConfig = require(path.resolve(projectRootPath, 'composer.json'));
    if (composerConfig.extra && composerConfig.extra['public-dir']) {
        publicDir = composerConfig.extra['public-dir'];
    }

    // default value for version must match default value in SuluVersionPass.php
    let suluVersion = '_._._';
    if (fs.existsSync(path.resolve(projectRootPath, 'composer.lock'))) {
        const composerLock = JSON.parse(fs.readFileSync(path.resolve(projectRootPath, 'composer.lock')));
        const suluPackage = composerLock.packages.find((packageItem) => packageItem.name === 'sulu/sulu');
        suluVersion = suluPackage ? suluPackage.version : suluVersion;
    }

    const webpack = require(path.resolve(nodeModulesPath, 'webpack'));
    const ManifestPlugin = require(path.resolve(nodeModulesPath, 'webpack-manifest-plugin')).WebpackManifestPlugin;
    const MiniCssExtractPlugin = require(path.resolve(nodeModulesPath, 'mini-css-extract-plugin'));
    const MinimizerPlugin = require(path.resolve(nodeModulesPath, 'minimizer-webpack-plugin'));

    // The admin has never been running in browsers without optional chaining, because its dependencies use it. Listing them
    // in the browserslist would only make the code bigger. The remaining browsers do not need any polyfill.
    const browsers = 'last 2 versions and not dead, not op_mini all, not kaios < 3';

    // the sulu bundles are compiled with their own babel options, so projects and extensions keep their configuration
    const resolveTool = (name) => require.resolve(name, {
        paths: [path.resolve(nodeModulesPath, 'sulu-admin-bundle'), nodeModulesPath, __dirname],
    });
    const suluBabelOptions = {
        babelrc: false,
        configFile: false,
        cacheDirectory: true,
        cacheCompression: false,
        compact: argv.mode === 'production',
        ...createBabelOptions(resolveTool, {modules: false, bugfixes: true, targets: browsers}),
    };

    // extensions are written for React 17 and MobX 4: the compat modules add what newer versions removed
    const compat = (name) => path.resolve(nodeModulesPath, 'sulu-admin-bundle', 'compat', name);
    const original = (name, file) => path.join(path.dirname(resolveTool(name + '/package.json')), file);

    return {
        entry: [path.resolve(__dirname, 'index.ts')],
        // has to match the browsers above, it decides about the syntax the minimizer is allowed to use
        target: ['web', 'es2020'],
        output: {
            clean: true,
            path: path.resolve(projectRootPath, publicDir, outputPath),
            filename: '[name].[chunkhash].js',
            assetModuleFilename: '[name].[contenthash][ext]',
        },
        stats: 'minimal',
        performance: {
            hints: false,
        },
        snapshot: {
            // detect changes in "node_modules/@sulu": https://github.com/webpack/webpack/issues/11612
            managedPaths: [],
        },
        devtool: argv.mode === 'development' ? 'eval-source-map' : 'source-map',
        plugins: [
            new MiniCssExtractPlugin({
                filename: '[name].[chunkhash].css',
            }),
            new ManifestPlugin({
                map: (file) => {
                    // see https://github.com/shellscape/webpack-manifest-plugin/issues/229
                    file.path = file.path.replace(/^auto\//, '/' + outputPath + '/');
                    return file;
                },
            }),
            new webpack.DefinePlugin({
                SULU_ADMIN_BUILD_VERSION: JSON.stringify(suluVersion),
            }),
        ],
        optimization: {
            minimizer: [
                new MinimizerPlugin({
                    terserOptions: {
                        compress: {passes: 3},
                    },
                }),
                new MinimizerPlugin({
                    test: /\.css(\?.*)?$/i,
                    minify: {implementation: webpack.css.cssMinify},
                }),
            ],
        },
        resolve: {
            extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
            alias: {
                'mobx$': compat('mobx'),
                'mobx/lib/mobx$': compat('mobx'),
                'mobx-react$': compat('mobx-react'),
                'react$': compat('react'),
                'react/jsx-runtime$': compat('react-jsx-runtime'),
                'react/jsx-dev-runtime$': compat('react-jsx-runtime'),
                'react-dom$': compat('react-dom'),
                'react-dom/client$': compat('react-dom'),
                'moment$': compat('moment'),
                '@original/moment$': original('moment', 'moment.js'),
                '@original/mobx$': original('mobx', 'dist/mobx.esm.js'),
                '@original/mobx-react$': original('mobx-react', 'dist/mobxreact.esm.js'),
                '@original/react$': original('react', 'index.js'),
                '@original/react/jsx-runtime$': original('react', 'jsx-runtime.js'),
                '@original/react-dom$': original('react-dom', 'index.js'),
                '@original/react-dom/client$': original('react-dom', 'client.js'),
                'fos-jsrouting': path.resolve(
                    projectRootPath,
                    'vendor/friendsofsymfony/jsrouting-bundle/Resources/public/js'
                ),
            },
            symlinks: false, // @see https://github.com/sulu/sulu/pull/6117
        },
        resolveLoader: {
            symlinks: false, // @see https://github.com/sulu/sulu/pull/6117
        },
        module: {
            rules: [
                {
                    test: /\.tsx?$/,
                    use: {
                        loader: 'babel-loader',
                        options: suluBabelOptions,
                    },
                },
                {
                    test: /\.js$/,
                    include: /node_modules[/\\](@ckeditor|array-move|lodash-es|vanilla-colorful)[/\\]/,
                    use: {
                        loader: 'babel-loader',
                        options: {
                            babelrc: false,
                            configFile: false,
                            cacheDirectory: true,
                            cacheCompression: false,
                            compact: argv.mode === 'production',
                            presets: [[resolveTool('@babel/preset-env'), {modules: false, targets: browsers}]],
                        },
                    },
                },
                {
                    test: /\.js$/,
                    exclude: [
                        /node_modules[/\\](?!sulu-(.*)-bundle[/\\])/,
                        /friendsofsymfony[/\\]jsrouting-bundle/,
                    ],
                    use: {
                        loader: 'babel-loader',
                        options: {
                            cacheDirectory: true,
                            cacheCompression: false,
                            compact: argv.mode === 'production',
                        },
                    },
                },
                {
                    test: /\.css/,
                    use: [
                        {
                            loader: MiniCssExtractPlugin.loader,
                        },
                        // style loader not required: https://github.com/webpack-contrib/css-loader#recommend

                        'css-loader',
                    ],
                },
                {
                    test: /\.(scss)$/,
                    use: [
                        {
                            loader: MiniCssExtractPlugin.loader,
                        },
                        {
                            loader: 'css-loader',
                            options: {
                                modules: {
                                    getLocalIdent: (context, identName, local) => local + '--' + createHash('md5')
                                        .update(path.relative(context.rootContext, context.resourcePath))
                                        .digest('hex')
                                        .slice(0, 6),
                                    exportLocalsConvention: 'camelCase',
                                },
                                importLoaders: 1,
                            },
                        },
                        'postcss-loader',
                    ],
                },
                {
                    // CKEditor plugins icons
                    test: /\.svg$/,
                    issuer: /\.[jt]sx?$/, // avoid problems with .svg fonts in css/scss files
                    type: 'asset/source',
                },
                {
                    test: /\.(jpg|gif|png)(\?.*$|$)/,
                    type: 'asset/resource',
                    generator: {
                        filename: 'images/[name].[contenthash][ext]',
                    },
                },
            ],
        },
    };
};
