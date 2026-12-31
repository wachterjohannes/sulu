import React from 'react';
import classNames from 'classnames';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Overlay from '../../components/Overlay';
import Snackbar from '../../components/Snackbar';
import assertSet from '../../services/assertSet';
import {translate} from '../../utils';
import Form from '../Form';
import Router from '../../services/Router';
import formOverlayStyles from './formOverlay.scss';
import type {FormStoreInterface} from '../Form/types';
import type {ResourceFormStore} from '../Form';
import type {Size} from '../../components/Overlay/types';
import type {ComponentRef} from 'react';

type Props = {
    confirmDisabled: boolean,
    confirmLoading: boolean,
    confirmText: string,
    /** Styles the box around the form, for example to set a width the sizes of the overlay do not offer. */
    contentClassName?: string,
    /** An error of the caller's own confirm step, shown above the fields while the overlay stays open. */
    errorMessage?: string | null | undefined,
    formStore: FormStoreInterface | ResourceFormStore,
    locales?: Array<string> | null | undefined,
    onClose: () => void,
    onConfirm: () => unknown,
    onErrorMessageClose?: () => void,
    onFieldFinish?: (dataPath: string, schemaPath: string) => void,
    open: boolean,
    router?: Router,
    size?: Size,
    title: string,
};

interface FormOverlaySelf {
    formRef: ComponentRef<typeof Form> | null | undefined,
    formErrors: Array<string>,
    readonly confirmLoading: boolean,
    handleOverlayConfirm: () => void,
    handleFormSubmit: () => void,
    handleFormError: () => void,
    handleErrorSnackbarClose: () => void,
    handleErrorMessageClose: () => void,
    handleFieldFinish: (dataPath: string, schemaPath: string) => void,
    setFormRef: (formRef?: ComponentRef<typeof Form> | null | undefined) => void,
}

const FormOverlay = extendable(function FormOverlay(props: Props, self: FormOverlaySelf) {
    const {
        confirmDisabled,
        confirmText,
        contentClassName,
        errorMessage,
        formStore,
        locales,
        onClose,
        open,
        router,
        size,
        title,
    } = props;

    const formError = self.formErrors[self.formErrors.length - 1];

    return (
        <Overlay
            confirmDisabled={confirmDisabled}
            confirmLoading={self.confirmLoading}
            confirmText={confirmText}
            onClose={onClose}
            onConfirm={self.handleOverlayConfirm}
            open={open}
            size={size}
            title={title}
        >
            {/* The overlay's own snackbar floats over the title and the close icon, so errors stay in the body. */}
            {/* They stick to the top of the scrolling body, so a scrolled form still shows them. */}
            {(formError || errorMessage) &&
                <div className={formOverlayStyles.errors}>
                    {formError &&
                        <div role="alert">
                            <Snackbar
                                message={formError}
                                onCloseClick={self.handleErrorSnackbarClose}
                                type="error"
                            />
                        </div>
                    }
                    {errorMessage &&
                        <div role="alert">
                            <Snackbar
                                message={errorMessage}
                                onCloseClick={self.handleErrorMessageClose}
                                type="error"
                            />
                        </div>
                    }
                </div>
            }
            <div className={classNames(formOverlayStyles.form, contentClassName)}>
                <Form
                    locales={locales}
                    onError={self.handleFormError}
                    onFieldFinish={self.handleFieldFinish}
                    onSubmit={self.handleFormSubmit}
                    ref={self.setFormRef}
                    router={router}
                    store={formStore}
                />
            </div>
        </Overlay>
    );
}, {
    defaultProps: {
        confirmDisabled: false,
        confirmLoading: false,
    },
    setup(self) {
        self.handleOverlayConfirm = () => {
            assertSet(self.formRef, 'form reference');

            // calling formRef.submit() will trigger either handleFormSubmit() or handleFormError()
            self.formRef.submit();
        };

        self.handleFormSubmit = () => {
            const {
                formStore,
                onConfirm,
            } = self.props;

            // save data before calling onConfirm callback if formstore is instance of ResourceFormStore
            if ('save' in formStore && typeof formStore.save === 'function') {
                formStore.save()
                    .then(() => {
                        onConfirm();
                    })
                    .catch(action((error) => {
                        self.formErrors.push(
                            error.detail || error.title || translate('sulu_admin.form_save_server_error')
                        );
                    }));
            } else {
                onConfirm();
            }
        };

        self.handleFormError = () => {
            const {errorMessage, onErrorMessageClose} = self.props;

            // A new invalid submit outdates the server text of the one before.
            if (errorMessage && onErrorMessageClose) {
                onErrorMessageClose();
            }

            self.formErrors.push(translate('sulu_admin.form_contains_invalid_values'));
        };

        self.handleErrorSnackbarClose = action(() => {
            self.formErrors.pop();
        });

        self.handleErrorMessageClose = () => {
            const {onErrorMessageClose} = self.props;

            if (onErrorMessageClose) {
                onErrorMessageClose();
            }
        };

        self.handleFieldFinish = (dataPath: string, schemaPath: string) => {
            const {onFieldFinish} = self.props;

            if (onFieldFinish) {
                onFieldFinish(dataPath, schemaPath);
            }
        };

        self.setFormRef = (formRef?: ComponentRef<typeof Form> | null | undefined) => {
            self.formRef = formRef;
        };
    },
    methods: {
        formErrors: [] as Array<string>,

        componentDidUpdate(prevProps: Props) {
            const {errorMessage, open} = this.props;

            if (prevProps.open === false && open === true) {
                this.formErrors = [];
            }

            // The server text is the newer answer, so the older client lines must not stand beside it.
            if (!prevProps.errorMessage && errorMessage) {
                this.formErrors = [];
            }
        },

        get confirmLoading(): boolean {
            const {confirmLoading, formStore} = this.props;

            // disable confirm button while saving if formstore is instance of ResourceFormStore
            const formStoreSaving = 'saving' in formStore && typeof formStore.saving === 'boolean' && formStore.saving;

            return confirmLoading || formStoreSaving;
        },
    },
});

decorate(FormOverlay, {
    formErrors: observable,
    confirmLoading: computed,
});

export default FormOverlay;
