import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {ResourceStore} from 'sulu-admin-bundle/stores';
import {Form, resourceFormStoreFactory} from 'sulu-admin-bundle/containers';
import {translate} from 'sulu-admin-bundle/utils';
import {Dialog, Overlay} from 'sulu-admin-bundle/components';
import collectionFormOverlayStyles from './collectionFormOverlay.scss';
import type {ComponentRef} from 'react';
import type {FormStoreInterface} from 'sulu-admin-bundle/containers';
import type {OverlayType, OperationType} from './types';

type Props = {
    onClose: () => void,
    onConfirm: (resourceStore: ResourceStore) => void,
    operationType: OperationType,
    overlayType: OverlayType,
    resourceStore: ResourceStore,
};

const FORM_KEY = 'collection_details';

interface CollectionFormOverlaySelf {
    formRef: ComponentRef<typeof Form> | null | undefined,
    title: string,
    formStore: FormStoreInterface,
    setFormRef: (formRef?: ComponentRef<typeof Form> | null | undefined) => void,
    handleConfirm: () => void,
    handleClose: () => void,
    handleSubmit: () => undefined,
}

const CollectionFormOverlay = extendable(function CollectionFormOverlay(props: Props, self: CollectionFormOverlaySelf) {
    const {
        operationType,
        overlayType,
        resourceStore,
    } = props;
    const open = operationType === 'create' || operationType === 'update';
    const confirmText = translate('sulu_admin.ok');
    const cancelText = translate('sulu_admin.cancel');
    const form = (
        <Form
            onSubmit={self.handleSubmit}
            ref={self.setFormRef}
            store={self.formStore}
        />
    );

    if (overlayType === 'dialog') {
        return (
            <Dialog
                cancelText={cancelText}
                confirmLoading={resourceStore.saving}
                confirmText={confirmText}
                onCancel={self.handleClose}
                onConfirm={self.handleConfirm}
                open={open}
                title={self.title}
            >
                {form}
            </Dialog>
        );
    }

    return (
        <Overlay
            confirmLoading={resourceStore.saving}
            confirmText={confirmText}
            onClose={self.handleClose}
            onConfirm={self.handleConfirm}
            open={open}
            title={self.title}
        >
            <div className={collectionFormOverlayStyles.overlay}>
                {form}
            </div>
        </Overlay>
    );
}, {
    setup(self) {
        self.setFormRef = (formRef?: ComponentRef<typeof Form> | null | undefined) => {
            self.formRef = formRef;
        };

        self.handleConfirm = () => {
            if (self.formRef) {
                self.formRef.submit();
            }
        };

        self.handleClose = () => {
            self.props.onClose();
        };

        self.handleSubmit = () => {
            const {onConfirm, resourceStore} = self.props;
            onConfirm(resourceStore);
        };

        const {resourceStore} = self.props;
        self.formStore = resourceFormStoreFactory.createFromResourceStore(resourceStore, FORM_KEY);
    },
    methods: {
        componentDidUpdate(prevProps: Props) {
            const {operationType} = this.props;

            if (operationType) {
                this.title = operationType === 'create'
                    ? translate('sulu_media.add_collection')
                    : translate('sulu_media.edit_collection');
            }

            if (this.props.resourceStore !== prevProps.resourceStore) {
                this.formStore.destroy();
                this.formStore = resourceFormStoreFactory.createFromResourceStore(this.props.resourceStore, FORM_KEY);
            }
        },

        componentWillUnmount() {
            this.formStore.destroy();
        },
    },
});

decorate(CollectionFormOverlay, {
    title: observable,
    formStore: observable,
    componentDidUpdate: action,
});

export default CollectionFormOverlay;
