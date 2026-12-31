import React from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Overlay from '../../components/Overlay';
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
    formStore: FormStoreInterface | ResourceFormStore,
    onClose: () => void,
    onConfirm: () => void,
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
    handleFieldFinish: (dataPath: string, schemaPath: string) => void,
    setFormRef: (formRef?: ComponentRef<typeof Form> | null | undefined) => void,
}

const FormOverlay = extendable(function FormOverlay(props: Props, self: FormOverlaySelf) {
    const {
        confirmDisabled,
        confirmText,
        formStore,
        onClose,
        open,
        router,
        size,
        title,
    } = props;

    return (
        <Overlay
            confirmDisabled={confirmDisabled}
            confirmLoading={self.confirmLoading}
            confirmText={confirmText}
            onClose={onClose}
            onConfirm={self.handleOverlayConfirm}
            onSnackbarCloseClick={self.handleErrorSnackbarClose}
            open={open}
            size={size}
            snackbarMessage={self.formErrors[self.formErrors.length - 1]}
            snackbarType="error"
            title={title}
        >
            <div className={formOverlayStyles.form}>
                <Form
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
            if (!self.formRef) {
                throw new Error('The Form ref has not been set! This should not happen and is likely a bug.');
            }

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
            self.formErrors.push(translate('sulu_admin.form_contains_invalid_values'));
        };

        self.handleErrorSnackbarClose = action(() => {
            self.formErrors.pop();
        });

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
            const {open} = this.props;

            if (prevProps.open === false && open === true) {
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
