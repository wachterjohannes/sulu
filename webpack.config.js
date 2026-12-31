/* eslint-disable import/no-nodejs-modules */
/* eslint-disable import/no-dynamic-require */
const fs = require('fs');
const path = require('path');
const {createHash} = require('crypto');
const {createOptions: createBabelOptions} = require('./babel.config.js');
const {dependencies} = require('./package.json');
const PrivateNamesPlugin = require('./webpack-private-names-plugin.js');

module.exports = (env, argv) => {
    env = env ? env : {};
    argv = argv ? argv : {};

    const outputPath = env && env.output_path ? env.output_path : path.join('build', 'admin');

    const projectRootPath = env && env.project_root_path ? env.project_root_path : __dirname;
    const nodeModulesPath = env && env.node_modules_path
        ? env.node_modules_path
        : path.resolve(projectRootPath, 'node_modules');

    const throwOutdatedError = (name) => {
        throw new Error(
            'The package "' + name + '" in "' + nodeModulesPath + '" does not belong to the installed version of '
            + 'Sulu. Run "bin/adminconsole sulu:admin:update-build", or delete the "node_modules" directory and the '
            + 'lock file of your package manager and install the dependencies again.'
        );
    };

    // npm does not notice that the bundles in the vendor directory have changed and keeps copies of the old version
    const readDependencies = (directory) => JSON.parse(
        fs.readFileSync(path.resolve(directory, 'package.json'))
    ).dependencies;
    for (const [name, bundlePath] of Object.entries(dependencies)) {
        const installedPath = path.resolve(nodeModulesPath, name);
        const sourcePath = path.resolve(__dirname, bundlePath.replace('file:', ''));

        if (
            fs.existsSync(installedPath)
            && JSON.stringify(readDependencies(installedPath)) !== JSON.stringify(readDependencies(sourcePath))
        ) {
            throwOutdatedError(name);
        }
    }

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

    // The admin has never been running in browsers without optional chaining, because its dependencies use it. Listing
    // them in the browserslist would only make the code bigger. The remaining browsers do not need any polyfill.
    const browsers = 'last 2 versions and not dead, not op_mini all, not kaios < 3';

    // the sulu bundles are compiled with their own babel options, so projects and extensions keep their configuration
    // the dependencies of the admin bundle win over the ones of the project, which may list React 17 and MobX 4
    const adminBundlePath = path.resolve(nodeModulesPath, 'sulu-admin-bundle');
    const resolveTool = (name) => require.resolve(name, {
        // pnpm only installs links, the dependencies are next to the real directory
        paths: [fs.realpathSync(adminBundlePath), adminBundlePath, nodeModulesPath, __dirname],
    });
    const suluBabelOptions = {
        babelrc: false,
        configFile: false,
        cacheDirectory: true,
        cacheCompression: false,
        // the plugins of sulu are no packages with a version, so their code decides if the cache is valid
        cacheIdentifier: ['babel.config.js', 'babel-plugin-mobx-decorators.js'].reduce(
            (hash, file) => hash.update(fs.readFileSync(path.resolve(__dirname, file))),
            createHash('md5').update(require(resolveTool('@babel/core')).version)
        ).digest('hex'),
        compact: argv.mode === 'production',
        ...createBabelOptions(resolveTool, {modules: false, bugfixes: true, targets: browsers}),
    };

    // extensions are written for React 17 and MobX 4: the compat modules add what newer versions removed
    const compat = (name) => path.resolve(nodeModulesPath, 'sulu-admin-bundle', 'compat', name);
    const adminDependencies = readDependencies(adminBundlePath);
    const original = (name, file) => {
        const packageFile = resolveTool(name + '/package.json');
        // these versions are fixed, an old lock file would lead to the ones of the project
        if (/^\d/.test(adminDependencies[name]) && require(packageFile).version !== adminDependencies[name]) {
            throwOutdatedError(name);
        }

        return path.join(path.dirname(packageFile), file);
    };

    const leafletCompat = path.resolve(nodeModulesPath, 'sulu-location-bundle', 'compat', 'leaflet.js');
    const leafletAlias = fs.existsSync(leafletCompat)
        ? {'leaflet$': leafletCompat, '@original/leaflet$': original('leaflet', 'dist/leaflet-src.js')}
        : {};

    // "styles['my-class']" only works for the stylesheets of extensions, the core does not need these names
    const suluBundles = new RegExp('[/\\\\]node_modules[/\\\\](' + Object.keys(dependencies).join('|') + ')[/\\\\]');
    const getSuluClassName = (name) => {
        const camelCaseName = name.replace(/-+(\w)/g, (_, character) => character.toUpperCase());

        // numbered classes are looked up with "styles['colSpan-' + colSpan]"
        return /-\d+$/.test(name) ? [name, camelCaseName] : camelCaseName;
    };
    const createScssLoaders = (exportLocalsConvention) => [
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
                    exportLocalsConvention,
                },
                importLoaders: 1,
            },
        },
        'postcss-loader',
    ];

    const terserOptions = {
        compress: {passes: 3},
    };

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
            new PrivateNamesPlugin(terserOptions),
        ],
        optimization: {
            minimizer: [
                new MinimizerPlugin({
                    terserOptions,
                }),
                new MinimizerPlugin({
                    test: /\.css(\?.*)?$/i,
                    minify: {implementation: webpack.css.cssMinify},
                }),
            ],
        },
        resolve: {
            extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
            // extensions may import the files of sulu with the extension they had before
            extensionAlias: {'.js': ['.js', '.ts', '.tsx']},
            alias: {
                'mobx$': compat('mobx'),
                'mobx/lib/mobx$': compat('mobx'),
                'mobx-react$': compat('mobx-react'),
                'react$': compat('react'),
                'react/jsx-runtime$': compat('react-jsx-runtime'),
                'react/jsx-dev-runtime$': compat('react-jsx-runtime'),
                'react-dom$': compat('react-dom'),
                'react-dom/client$': compat('react-dom'),
                // only used by extensions, would be the version of the project otherwise
                'react-dom/server$': original('react-dom', 'server.browser.js'),
                'moment$': compat('moment'),
                // smaller replacements for packages of which CKEditor uses only a few functions
                'color-convert$': compat('color-convert'),
                'color-parse$': compat('color-parse'),
                'es-toolkit/compat$': compat('es-toolkit'),
                // smaller implementations, which have to be shared with the extensions because of their state
                'jexl$': compat('jexl'),
                'loglevel$': compat('loglevel'),
                ...leafletAlias,
                '@original/es-toolkit/compat$': original('es-toolkit', 'dist/compat/index.mjs'),
                '@original/moment$': original('moment', 'moment.js'),
                '@original/mobx$': original('mobx', 'dist/mobx.esm.js'),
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
                // projects change some of these rules by their index, so new ones have to be added at the end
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
                    test: /\.scss$/,
                    oneOf: [
                        {
                            include: suluBundles,
                            use: createScssLoaders(getSuluClassName),
                        },
                        {
                            use: createScssLoaders('camelCase'),
                        },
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
                {
                    // only imported by extensions, "ajv" would be part of every build otherwise
                    test: /[/\\]sulu-admin-bundle[/\\]utils[/\\]Ajv[/\\]/,
                    sideEffects: false,
                },
                {
                    // the compat modules are built on top of the original packages, which must not get them back
                    test: /\.js$/,
                    include: /node_modules[/\\](react|react-dom)[/\\]/,
                    resolve: {
                        alias: {
                            'react$': original('react', 'index.js'),
                            'react-dom$': original('react-dom', 'index.js'),
                        },
                    },
                },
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
            ],
        },
    };
};
