import {action, decorate, observable, toJS} from 'mobx';
import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import FormOverlay from 'sulu-admin-bundle/containers/FormOverlay';
import {translate} from 'sulu-admin-bundle/utils/Translator';
import {ResourceRequester} from 'sulu-admin-bundle/services';
import SchemaFormStoreDecorator from 'sulu-admin-bundle/containers/Form/stores/SchemaFormStoreDecorator';
import MemoryFormStore from 'sulu-admin-bundle/containers/Form/stores/MemoryFormStore';
import type {FormStoreInterface} from 'sulu-admin-bundle/containers/Form/types';

type Props = {
    confirmLoading: boolean,
    formKey: string | null | undefined,
    onClose: () => void,
    onConfirm: (data: {[key: string]: any}) => void,
    open: boolean,
    trashItemId: string | null | undefined | number,
};

type Self = {
    formStore: FormStoreInterface | null | undefined,
    updateFormStoreInstance(): void,
    handleConfirm: () => void,
};

const RestoreFormOverlay = extendable(function RestoreFormOverlay({confirmLoading, onClose, open}: Props, self: Self) {
    const {formStore} = self;

    if (!formStore) {
        return null;
    }

    return (
        <FormOverlay
            confirmLoading={confirmLoading}
            confirmText={translate('sulu_admin.ok')}
            formStore={formStore}
            onClose={onClose}
            onConfirm={self.handleConfirm}
            open={open}
            size="small"
            title={translate('sulu_trash.restore_element')}
        />
    );
}, {
    defaultProps: {
        confirmLoading: false,
    },
    setup(self) {
        self.handleConfirm = () => {
            const {onConfirm} = self.props;

            onConfirm(toJS(self.formStore!.data));
        };
    },
    methods: {
        formStore: undefined,

        componentDidMount() {
            this.updateFormStoreInstance();
        },

        componentDidUpdate(prevProps: Props) {
            const {open, formKey, trashItemId} = this.props;

            if (prevProps.formKey !== formKey
                || prevProps.trashItemId !== trashItemId
                || !prevProps.open && open
            ) {
                this.updateFormStoreInstance();
            }
        },

        componentWillUnmount() {
            if (this.formStore) {
                this.formStore.destroy();
            }
        },

        updateFormStoreInstance: action(function(this: Self & {props: Props}) {
            const {formKey, trashItemId} = this.props;

            if (this.formStore) {
                this.formStore.destroy();
                this.formStore = null;
            }

            if (!formKey || !trashItemId) {
                return;
            }

            const formStore = new SchemaFormStoreDecorator(
                (schema, jsonSchema) => {
                    const store = new MemoryFormStore({}, schema, jsonSchema);
                    store.loading = true;

                    return store;
                },
                formKey
            );

            ResourceRequester.get('trash_items', {id: trashItemId}).then(action((response) => {
                formStore.changeMultiple(response.restoreData, {isServerValue: true});
                formStore.loading = false;
            }));

            this.formStore = formStore;
        }),
    },
});

decorate(RestoreFormOverlay, {
    formStore: observable,
});

export default RestoreFormOverlay;
