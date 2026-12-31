/**
 * Compiles the MobX decorators of a class to a single call of "decorate":
 *
 *     class Store {                              class Store {
 *         @observable value = 1;
 *         @computed get double() {...}               get double() {...}
 *         @action load = () => {...};     =>         load = () => {...};
 *     }                                          }
 *                                                decorate(Store, {value: observable, double: computed, load: action}, {
 *                                                    value() { return 1; },
 *                                                });
 *
 * The babel plugin for legacy decorators adds several hundred characters of helper functions to every file and a long
 * function call for every member. It still compiles what this plugin leaves alone: classes with other decorators, and
 * tests, because they check that the code of extensions works, which is compiled with the configuration of the project.
 */
const NAMES = ['action', 'computed', 'observable'];

/** Returns "observable" for "observable", "observable.ref" and "observable.ref(...)", if it is imported from mobx. */
const getDecoratorName = (path) => {
    let expression = path.get('expression');
    while (!expression.isIdentifier()) {
        if (!expression.isCallExpression() && !expression.isMemberExpression()) {
            return undefined;
        }
        expression = expression.get(expression.isCallExpression() ? 'callee' : 'object');
    }
    const {name} = expression.node;
    const binding = path.scope.getBinding(name);

    return NAMES.includes(name) && binding && binding.path.parentPath.isImportDeclaration()
        && binding.path.parent.source.value === 'mobx' ? name : undefined;
};

module.exports = ({types: t}) => {
    const isSupported = (path) => !(path.node.decorators || []).length && path.get('body.body').every((member) => {
        const {computed, decorators, static: isStatic} = member.node;

        return !decorators || !decorators.length
            || decorators.length === 1 && !computed && !isStatic && getDecoratorName(member.get('decorators.0'));
    });

    const transformClass = (path, getHelper) => {
        const decorators = [];
        const initializers = [];
        path.get('body.body').forEach((member) => {
            const {node} = member;
            if (!node.decorators || !node.decorators.length) {
                return;
            }

            const name = getDecoratorName(member.get('decorators.0'));
            decorators.push(t.objectProperty(t.cloneNode(node.key), node.decorators[0].expression));
            node.decorators = null;
            // the constructor still assigns actions, but the values of observables are created when they are needed
            if (member.isClassProperty() && name !== 'action') {
                if (node.value) {
                    const body = t.blockStatement([t.returnStatement(node.value)]);
                    initializers.push(t.objectMethod('method', t.cloneNode(node.key), [], body));
                }
                member.remove();
            }
        });
        if (!decorators.length) {
            return;
        }

        const decorate = (target) => t.callExpression(getHelper(), [
            target,
            t.objectExpression(decorators),
            ...(initializers.length ? [t.objectExpression(initializers)] : []),
        ]);
        if (path.isClassExpression()) {
            path.replaceWith(decorate(path.node));
            path.skip();
        } else {
            path.node.id = path.node.id || path.scope.generateUidIdentifier('class');
            (path.parentPath.isExportDeclaration() ? path.parentPath : path)
                .insertAfter(t.expressionStatement(decorate(t.cloneNode(path.node.id))));
        }
    };

    return {
        name: 'mobx-decorators',
        visitor: {
            // all classes have to be finished before the plugins for decorators and class properties see them
            Program(program, {filename}) {
                if (/[/\\]tests[/\\]/.test(filename || '')) {
                    return;
                }

                let helper;
                const getHelper = () => t.cloneNode(helper = helper || program.scope.generateUidIdentifier('decorate'));
                program.traverse({
                    Class: {
                        exit(path) {
                            if (isSupported(path)) {
                                transformClass(path, getHelper);
                            }
                        },
                    },
                });
                if (helper) {
                    const specifier = t.importSpecifier(helper, t.identifier('decorate'));
                    program.unshiftContainer('body', t.importDeclaration([specifier], t.stringLiteral('mobx')));
                    program.scope.crawl();
                }
            },
        },
    };
};
