import React from 'react';
import {action, extendObservable} from 'mobx';
import {extendable} from '../../compat/extendable';
import FormOverlay from '../FormOverlay';
import MemoryFormStoreFactory from '../Form/stores/memoryFormStoreFactory';
import {Requester} from '../../services';
import {translate} from '../../utils';
import ActionButton from './ActionButton';
import type {FormStoreInterface} from '../Form';

type Props = {
    context?: Record<string, any>,
    formKey: string,
    source: string,
    url: string,
};

type Self = {
    formStore: FormStoreInterface,
    handleClose: () => void,
    handleConfirm: () => void,
    handleFieldFinish: () => void,
    handleOpen: () => void,
    open: boolean,
    props: Props,
    saving: boolean,
    valid: boolean,
};

/**
 * @internal
 */
export default extendable(function ActionOverlay(props: Props, self: Self) {
    return (
        <>
            <ActionButton
                messages={{
                    title: translate('sulu_admin.feedback'),
                }}
                onClick={self.handleOpen}
            />

            <FormOverlay
                confirmDisabled={!self.valid}
                confirmLoading={self.saving}
                confirmText={translate('sulu_admin.send')}
                formStore={self.formStore}
                onClose={self.handleClose}
                onConfirm={self.handleConfirm}
                onFieldFinish={self.handleFieldFinish}
                open={self.open}
                size="small"
                title={translate('sulu_admin.send_feedback')}
            />
        </>
    );
}, {
    setup(self) {
        extendObservable(self, {
            open: false,
            formStore: undefined,
            saving: false,
            valid: false,
        });

        self.handleOpen = action(() => {
            self.open = true;
        });

        self.handleConfirm = action(() => {
            self.saving = true;

            Requester.post(
                self.props.url,
                {
                    ...(self.formStore?.data || {}),
                    source: self.props.source,
                    context: self.props.context ?? {},
                }
            ).then(action(() => {
                self.saving = false;
                self.open = false;
                self.handleClose();
            })).catch(action(() => {
                self.saving = false;
                self.open = false;
            }));
        });

        self.handleClose = action(() => {
            self.formStore = MemoryFormStoreFactory.createFromFormKey(self.props.formKey);
            self.saving = false;
            self.open = false;
        });

        self.handleFieldFinish = () => {
            self.valid = self.formStore?.dirty && self.formStore?.validate();
        };

        self.formStore = MemoryFormStoreFactory.createFromFormKey(self.props.formKey);
    },
});
