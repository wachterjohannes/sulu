import React from 'react';
import {decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Dialog from '../../components/Dialog';
import {translate} from '../../utils';
import FormContainer from './Form';
import memoryFormStoreFactory from './stores/memoryFormStoreFactory';
import type {FormStoreInterface} from './../Form';

type Props = {
    locales: Array<string>,
    onCancel: () => void,
    onConfirm: (locale: string, options: Record<string, any>) => void,
    open: boolean,
};

interface GhostDialogSelf {
    selectedLocale: string,
    formStore: FormStoreInterface,
    handleCancel: () => void,
    handleConfirm: () => void,
}

const GhostDialog = extendable(function GhostDialog(props: Props, self: GhostDialogSelf) {
    const {
        open,
    } = props;

    return (
        <Dialog
            align="left"
            cancelText={translate('sulu_admin.no')}
            confirmText={translate('sulu_admin.yes')}
            onCancel={self.handleCancel}
            onConfirm={self.handleConfirm}
            open={open}
            title={translate('sulu_admin.ghost_dialog_title')}
        >
            <p>{translate('sulu_admin.ghost_dialog_description')}</p>
            <FormContainer
                onSubmit={self.handleConfirm}
                store={self.formStore}
            />
        </Dialog>
    );
}, {
    setup(self) {
        self.handleCancel = () => {
            self.props.onCancel();
        };

        self.handleConfirm = () => {
            const data = self.formStore.data;
            const options = Object.keys(data).reduce<Record<string, any>>((acc, key) => {
                if (key !== 'locale') {
                    acc[key] = data[key];
                }

                return acc;
            }, {});

            self.props.onConfirm(self.formStore.data.locale, options);
        };

        self.selectedLocale = self.props.locales[0];
        self.formStore = memoryFormStoreFactory.createFromFormKey(
            'ghost_copy_locale',
            undefined,
            undefined,
            undefined,
            {
                locales: self.props.locales,
            }
        );
    },
    methods: {
        selectedLocale: undefined,
    },
});

decorate(GhostDialog, {
    selectedLocale: observable,
});

export default GhostDialog;
