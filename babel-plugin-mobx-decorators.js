/**
 * Compiles the MobX decorators of a class to a single call of "decorate":
 *
 *     class Store {                              class Store {
 *         @observable value = 1;
 *         @computed get double() {...}               get double() {...}
 *         @action load = () => {...};     =>         constructor() { defineAction(this, 'load', () => {...}); }
 *     }                                          }
 *                                                decorate(Store, {value: observable, double: computed}, {
 *                                                    value() { return 1; },
 *                                                });
 *
 * An assignment "this.load = ..." in the constructor would call or fail because of an accessor that the subclass of an
 * extension has with the same name, but the field always belongs to the instance.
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

    const transformClass = (path, getHelper, actions) => {
        const decorators = [];
        const initializers = [];
        let hasActions = false;
        path.get('body.body').forEach((member) => {
            const {node} = member;
            if (!node.decorators || !node.decorators.length) {
                return;
            }

            const name = getDecoratorName(member.get('decorators.0'));
            if (member.isClassProperty() && node.value && member.get('decorators.0.expression').isIdentifier()
                && name === 'action'
            ) {
                // the plugin for class properties moves the value to the right place of the constructor
                node.decorators = null;
                actions.add(node.value);
                hasActions = true;

                return;
            }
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
            return hasActions;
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

        return hasActions;
    };

    /** Replaces the assignments that the plugin for class properties created. */
    const transformActions = (program, actions, helper) => {
        program.traverse({
            AssignmentExpression(path) {
                const {left, right} = path.node;
                if (actions.delete(right)) {
                    path.replaceWith(t.callExpression(t.cloneNode(helper), [
                        left.object,
                        left.computed ? left.property : t.stringLiteral(left.property.name),
                        right,
                    ]));
                }
            },
        });
        if (actions.size) {
            throw program.buildCodeFrameError('A field with "@action" was not compiled to an assignment.');
        }
    };

    return {
        name: 'mobx-decorators',
        visitor: {
            Program: {
                // all classes have to be finished before the plugins for decorators and class properties see them
                enter(program, state) {
                    if (/[/\\]tests[/\\]/.test(state.filename || '')) {
                        return;
                    }

                    const helpers = {};
                    const getHelper = (name) => {
                        helpers[name] = helpers[name] || program.scope.generateUidIdentifier(name);

                        return t.cloneNode(helpers[name]);
                    };
                    const actions = state.actions = new Set();
                    program.traverse({
                        Class: {
                            exit(path) {
                                if (isSupported(path) && transformClass(path, () => getHelper('decorate'), actions)) {
                                    getHelper('defineAction');
                                }
                            },
                        },
                    });
                    const names = Object.keys(helpers);
                    if (names.length) {
                        const specifiers = names.map((name) => t.importSpecifier(helpers[name], t.identifier(name)));
                        program.unshiftContainer('body', t.importDeclaration(specifiers, t.stringLiteral('mobx')));
                        program.scope.crawl();
                    }
                    state.defineAction = helpers.defineAction;
                },
                exit(program, {actions, defineAction}) {
                    defineAction && transformActions(program, actions, defineAction);
                },
            },
        },
    };
};
