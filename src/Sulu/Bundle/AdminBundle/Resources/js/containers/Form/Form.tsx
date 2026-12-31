import {action, autorun, computed, decorate, observable, toJS} from 'mobx';
import React, {Fragment} from 'react';
import log from 'loglevel';
import {extendable} from '../../compat/extendable';
import Loader from '../../components/Loader';
import Hint from '../../components/Hint';
import Router from '../../services/Router';
import {translate} from '../../utils';
import Renderer from './Renderer';
import FormInspector from './FormInspector';
import GhostDialog from './GhostDialog';
import MissingTypeDialog from './MissingTypeDialog';
import type {ChangeContext, FormStoreInterface} from './types';

type SubmitResult = Promise<Record<string, any> | void> | null | undefined | void;

type Props = {
    locales?: Array<string> | null | undefined,
    onError?: (errors: Record<string, any>) => void,
    onFieldFinish?: (dataPath: string, schemaPath: string) => void,
    onMissingTypeCancel?: () => void,
    onSubmit: (action?: string | null | undefined | {[key: string]: any}) => SubmitResult,
    onSuccess?: () => void,
    router?: Router,
    store: FormStoreInterface,
};

interface FormSelf {
    showAllErrors: boolean,
    displayGhostDialog: boolean,
    displayGhostDialogDisposer: () => void,
    readonly formInspector: FormInspector,
    submit: (options?: string | null | undefined | {[key: string]: any}) => SubmitResult,
    handleChange: (name: string, value?: unknown, context?: ChangeContext) => void,
    showGhostDialog(): void,
    hideGhostDialog(): void,
    handleGhostDialogCancel: () => void,
    handleGhostDialogConfirm: (locale: string, options: Record<string, any>) => void,
    handleMissingTypeDialogConfirm: (type: string) => void,
    handleMissingTypeDialogCancel: () => void,
    handleFieldFinish: (dataPath: string, schemaPath: string) => void,
}

const Form = extendable(function Form(props: Props, self: FormSelf) {
    const {onSuccess, router, store} = props;
    const {
        data: {
            availableLocales = null,
        } = {availableLocales: null},
    } = store;

    if (store.forbidden) {
        return <Hint icon="su-lock" title={translate('sulu_admin.no_permissions')} />;
    }

    if (store.notFound) {
        return <Hint icon="su-battery-low" title={translate('sulu_admin.not_found')} />;
    }

    if (store.unexpectedError) {
        return <Hint icon="su-exclamation-triangle" title={translate('sulu_admin.unexpected_error')} />;
    }

    if (store.loading) {
        return <Loader />;
    }

    return (
        <Fragment>
            {store.id && availableLocales &&
                <GhostDialog
                    locales={availableLocales}
                    onCancel={self.handleGhostDialogCancel}
                    onConfirm={self.handleGhostDialogConfirm}
                    open={self.displayGhostDialog}
                />
            }
            <MissingTypeDialog
                onCancel={self.handleMissingTypeDialogCancel}
                onConfirm={self.handleMissingTypeDialogConfirm}
                open={store.hasInvalidType}
                types={store.types}
            />
            {!store.hasInvalidType &&
                <Renderer
                    data={store.data}
                    dataPath=""
                    errors={store.errors}
                    formInspector={self.formInspector}
                    onChange={self.handleChange}
                    onFieldFinish={self.handleFieldFinish}
                    onSuccess={onSuccess}
                    router={router}
                    schema={store.schema}
                    schemaPath=""
                    showAllErrors={self.showAllErrors}
                    value={store.data}
                />
            }
        </Fragment>
    );
}, {
    setup(self) {
        /** @public */
        self.submit = action((options?: string | null | undefined | {[key: string]: any}) => {
            if (typeof options === 'string') {
                log.warn(
                    'Passing a string to the "submit" method is deprecated since 2.2 and will be removed. ' +
                    'Pass an object with an "action" property instead.'
                );
            }

            const {onError, onSubmit, store} = self.props;

            self.showAllErrors = true;

            if (store.validate()) {
                const submitPromise = onSubmit(options);
                if (submitPromise) {
                    return submitPromise.then((response) => {
                        self.formInspector.triggerSaveHandler(options);
                        return response;
                    });
                }

                return submitPromise;
            }

            if (onError) {
                return onError(store.errors);
            }
        });

        self.handleChange = (name: string, value?: unknown, context?: ChangeContext) => {
            self.props.store.change(name, value, context);
        };

        self.handleGhostDialogCancel = action(() => {
            self.hideGhostDialog();
        });

        self.handleGhostDialogConfirm = action((locale: string, options: Record<string, any>) => {
            const {store} = self.props;

            if (!store.copyFromLocale) {
                return;
            }

            store.copyFromLocale(locale, options);
            self.hideGhostDialog();
        });

        self.handleMissingTypeDialogConfirm = action((type: string) => {
            const {store} = self.props;

            store.changeType(type);
        });

        self.handleMissingTypeDialogCancel = action(() => {
            const {onMissingTypeCancel} = self.props;

            if (onMissingTypeCancel) {
                onMissingTypeCancel();
            }
        });

        self.handleFieldFinish = (dataPath: string, schemaPath: string) => {
            log.debug(
                'Finished editing field with dataPath "' + dataPath + '" and schemaPath "' + schemaPath + '"',
                toJS(self.formInspector.getValueByPath(dataPath))
            );
            const {store, onFieldFinish} = self.props;

            store.validate();
            self.formInspector.finishField(dataPath, schemaPath);

            if (onFieldFinish) {
                onFieldFinish(dataPath, schemaPath);
            }
        };

        self.displayGhostDialogDisposer = autorun(() => {
            const {store} = self.props;
            const {
                data: {
                    availableLocales,
                },
                loading,
                locale,
            } = store;

            if (loading) {
                self.hideGhostDialog();
                return;
            }

            if (availableLocales && locale && !availableLocales.includes(locale.get())) {
                self.showGhostDialog();
            }
        });
    },
    methods: {
        showAllErrors: false,

        displayGhostDialog: false,

        componentWillUnmount() {
            this.displayGhostDialogDisposer();
        },

        get formInspector(): FormInspector {
            return new FormInspector(this.props.store, this.props.locales);
        },

        showGhostDialog() {
            this.displayGhostDialog = true;
        },

        hideGhostDialog() {
            this.displayGhostDialog = false;
        },
    },
});

decorate(Form, {
    showAllErrors: observable,
    displayGhostDialog: observable,
    formInspector: computed,
    showGhostDialog: action,
    hideGhostDialog: action,
});

export default Form;
