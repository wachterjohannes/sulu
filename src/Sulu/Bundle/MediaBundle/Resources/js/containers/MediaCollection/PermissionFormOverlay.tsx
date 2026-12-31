import React, {Fragment} from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Form, memoryFormStoreFactory, resourceFormStoreFactory} from 'sulu-admin-bundle/containers';
import {Dialog, Overlay} from 'sulu-admin-bundle/components';
import {ResourceStore} from 'sulu-admin-bundle/stores';
import {translate} from 'sulu-admin-bundle/utils';
import permissionFormOverlayStyles from './permissionFormOverlay.scss';
import type {ComponentRef} from 'react';
import type {FormStoreInterface} from 'sulu-admin-bundle/containers';

type Props = {
    collectionId: number | null | undefined | string,
    hasChildren: boolean | null | undefined,
    onClose: () => void,
    onConfirm: () => void,
    open: boolean,
};

const API_OPTIONS = {resourceKey: 'media'};

interface PermissionFormOverlaySelf {
    showInheritDialog: boolean,
    error: string | null | undefined,
    permissionFormRef: ComponentRef<typeof Form> | null | undefined,
    inheritDialogFormRef: ComponentRef<typeof Form> | null | undefined,
    resourceStore: ResourceStore,
    formStore: FormStoreInterface,
    inheritDialogFormStore: FormStoreInterface,
    createFormStores(): void,
    destroyFormStores(): void,
    setPermissionFormRef: (permissionFormRef?: ComponentRef<typeof Form> | null | undefined) => void,
    setInheritDialogFormRef: (inheritDialogFormRef?: ComponentRef<typeof Form> | null | undefined) => void,
    handleConfirm: () => void,
    handleConfirmInherit: () => void,
    handleSubmitInherit: () => undefined,
    handleCancelInherit: () => void,
    handleSubmitPermission: (options?: string | null | undefined | {[key: string]: any}) => undefined,
    handleSnackbarCloseClick: () => void,
    handleClose: () => void,
}

const PermissionFormOverlay = extendable(function PermissionFormOverlay(props: Props, self: PermissionFormOverlaySelf) {
    const {open} = props;

    return (
        <Fragment>
            <Overlay
                confirmLoading={self.resourceStore && self.resourceStore.saving}
                confirmText={translate('sulu_admin.ok')}
                onClose={self.handleClose}
                onConfirm={self.handleConfirm}
                onSnackbarCloseClick={self.handleSnackbarCloseClick}
                open={open}
                size="small"
                snackbarMessage={self.error || undefined}
                snackbarType="error"
                title={translate('sulu_security.permissions')}
            >
                <div className={permissionFormOverlayStyles.overlay}>
                    <Form
                        onSubmit={self.handleSubmitPermission}
                        ref={self.setPermissionFormRef}
                        store={self.formStore}
                    />
                </div>
            </Overlay>
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmText={translate('sulu_admin.ok')}
                onCancel={self.handleCancelInherit}
                onConfirm={self.handleConfirmInherit}
                open={self.showInheritDialog}
                title={translate('sulu_security.inherit_permissions_title')}
            >
                <Form
                    onSubmit={self.handleSubmitInherit}
                    ref={self.setInheritDialogFormRef}
                    store={self.inheritDialogFormStore}
                />
            </Dialog>
        </Fragment>
    );
}, {
    setup(self) {
        self.setPermissionFormRef = (permissionFormRef?: ComponentRef<typeof Form> | null | undefined) => {
            self.permissionFormRef = permissionFormRef;
        };

        self.setInheritDialogFormRef = (inheritDialogFormRef?: ComponentRef<typeof Form> | null | undefined) => {
            self.inheritDialogFormRef = inheritDialogFormRef;
        };

        self.handleConfirm = action(() => {
            const {hasChildren} = self.props;

            if (hasChildren) {
                self.showInheritDialog = true;
            } else if (self.permissionFormRef) {
                self.permissionFormRef.submit();
            }
        });

        self.handleConfirmInherit = action(() => {
            self.showInheritDialog = false;
            if (self.inheritDialogFormRef) {
                self.inheritDialogFormRef.submit();
            }
        });

        self.handleSubmitInherit = action(() => {
            if (self.permissionFormRef) {
                self.permissionFormRef.submit(self.inheritDialogFormStore.data);
            }
        });

        self.handleCancelInherit = action(() => {
            self.showInheritDialog = false;
        });

        self.handleSubmitPermission = (options?: string | null | undefined | {[key: string]: any}) => {
            const {onConfirm} = self.props;

            if (typeof options === 'string') {
                throw new Error(
                    'The passed options should not be a string. This should not happen and is likely a bug.'
                );
            }

            self.resourceStore.save({...options, ...API_OPTIONS})
                .then(() => onConfirm())
                .catch((response) => {
                    response.json().then(action((data) => {
                        const message = data.detail || data.title || translate('sulu_admin.form_save_server_error');

                        if (!message) {
                            return;
                        }

                        self.error = message;
                    }));
                });
        };

        self.handleSnackbarCloseClick = action(() => {
            self.error = undefined;
        });

        self.handleClose = action(() => {
            const {onClose} = self.props;

            self.error = undefined;

            onClose();
        });

        self.createFormStores();
    },
    methods: {
        componentDidUpdate(prevProps: Props) {
            const {collectionId} = this.props;

            if (collectionId !== prevProps.collectionId) {
                this.error = undefined;
                this.destroyFormStores();
                this.createFormStores();
            }
        },

        showInheritDialog: false,

        componentWillUnmount() {
            this.destroyFormStores();
        },

        createFormStores() {
            const {collectionId} = this.props;
            this.resourceStore = new ResourceStore('permissions', collectionId, {}, API_OPTIONS);
            this.formStore = resourceFormStoreFactory.createFromResourceStore(
                this.resourceStore,
                'permission_details',
                API_OPTIONS
            );
            this.inheritDialogFormStore = memoryFormStoreFactory.createFromFormKey('permission_inheritance');
        },

        destroyFormStores() {
            this.resourceStore.destroy();
            this.formStore.destroy();
            this.inheritDialogFormStore.destroy();
        },
    },
});

decorate(PermissionFormOverlay, {
    showInheritDialog: observable,
    error: observable,
    componentDidUpdate: action,
});

export default PermissionFormOverlay;
