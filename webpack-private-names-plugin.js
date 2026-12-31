/**
 * Lets the minimizer shorten the private members of CKEditor and MobX (e.g. "_removeEventListener", "isTracing_"), the
 * largest part of their code that is left after the minification. Only names are shortened which
 *  - are used as member (".name") in one of these packages, and start or end with an underscore,
 *  - occur in no other module, so everything that sulu, extensions or other packages mention keeps its name,
 *  - are not built out of strings: CKEditor uses some names like "this.set('_isVisible', true)".
 * The list is created from the modules of every build, there is nothing to maintain for updates of these packages. All
 * new names start with an underscore, because CKEditor recognizes private members by it, and occur nowhere else.
 */
const PACKAGES = /[/\\]node_modules[/\\](@ckeditor|mobx)[/\\]/;
const CHARACTERS = 'etnriaoslcdupmhfgvbyxwkjqzETNRIAOSLCDUPMHFGVBYXWKJQZ';
const PLUGIN = 'PrivateNamesPlugin';

const createName = (index) => {
    let name = '';
    for (let rest = index; rest >= 0; rest = Math.floor(rest / CHARACTERS.length) - 1) {
        name += CHARACTERS[rest % CHARACTERS.length];
    }

    return '_' + name;
};

/** Returns the new name for every private name, all chunks have to use the same ones. */
const createNames = (modules) => {
    const members = new Map();
    const strings = new Set();
    const others = new Set();
    const all = new Set();

    for (const module of modules) {
        const originalSource = module.originalSource && module.originalSource();
        // fonts and images contain names only by accident
        if (!originalSource || !module.type.startsWith('javascript')) {
            continue;
        }

        const source = originalSource.source().toString();
        const isPackage = PACKAGES.test(module.resource);
        for (const [name] of source.matchAll(/\w*_\w*/g)) {
            all.add(name);
            isPackage || others.add(name);
        }
        if (isPackage) {
            for (const [, name] of source.matchAll(/\.(_[a-z]\w*|[a-z]\w*_)(?![\w$])/gi)) {
                members.set(name, (members.get(name) || 0) + 1);
            }
        }
        // includes the beginning of names that are put together, like `_is${name}` and '_is' + name
        const regex = isPackage
            ? /["'`](_[a-z]\w*|[a-z]\w*_(?!\w))/gi
            : /["'`](_[a-z]\w*)(?:["'`]\s*\+|\$\{)/gi;
        for (const [, string] of source.matchAll(regex)) {
            strings.add(string);
        }
    }

    const beginnings = [...strings].filter((string) => string.startsWith('_'));
    const names = [...members.keys()]
        .filter((name) => !others.has(name) && !strings.has(name)
            && !beginnings.some((beginning) => name.startsWith(beginning)))
        // the shortest names for the most frequent ones, independent of the order in which the modules were built
        .sort((name1, name2) => members.get(name2) - members.get(name1) || (name1 < name2 ? -1 : 1));

    let index = 0;

    return new Map(names.map((name) => {
        let newName;
        do {
            newName = createName(index++);
        } while (all.has(newName));

        return [name, newName];
    }));
};

module.exports = class PrivateNamesPlugin {
    /** @param terserOptions The options object of the minimizer, it is completed as soon as all modules are known. */
    constructor(terserOptions) {
        this.terserOptions = terserOptions;
    }

    apply(compiler) {
        compiler.hooks.compilation.tap(PLUGIN, (compilation) => {
            const {minimize} = compiler.options.optimization;
            // child compilations, e.g. for stylesheets, do not contain the packages
            if (compilation.compiler !== compiler || !minimize) {
                return;
            }

            let names = new Map();
            compilation.hooks.finishModules.tap(PLUGIN, (modules) => {
                names = createNames(modules);
                if (names.size) {
                    const props = Object.fromEntries([...names].map(([name, newName]) => ['$' + name, newName]));
                    const regex = new RegExp('^(?:' + [...names.keys()].join('|') + ')$');
                    this.terserOptions.mangle = {properties: {regex}};
                    this.terserOptions.nameCache = {props: {props}};
                }
            });

            // a name which was shortened in one file only would break the admin at some later point without a hint
            compilation.hooks.afterProcessAssets.tap(PLUGIN, (assets) => {
                const newNames = new Set(names.values());
                if (newNames.size !== names.size) {
                    compilation.errors.push(new Error(`${PLUGIN}: Two private names got the same short name.`));
                }
                for (const file of Object.keys(assets).filter((file) => /\.m?js$/.test(file))) {
                    const left = new Set();
                    for (const [, name] of assets[file].source().toString().matchAll(/\.(\w*_\w*)/g)) {
                        names.has(name) && left.add(name);
                    }
                    if (left.size) {
                        compilation.errors.push(new Error(
                            `${PLUGIN}: ${file} still contains names which are shortened in other files: `
                            + [...left].join(', ')
                        ));
                    }
                }
            });
        });
    }
};
