import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Dialog from '../../components/Dialog';
import Form from '../../components/Form';
import SingleSelect from '../../components/SingleSelect';
import {translate} from '../../utils/Translator';
import type {SchemaType} from './types';

type Props = {
    onCancel: () => void,
    onConfirm: (locale: string) => void,
    open: boolean,
    types: {[key: string]: SchemaType},
};

interface MissingTypeDialogSelf {
    selectedType: string,
    handleCancel: () => void,
    handleConfirm: () => void,
    handleTypeChange: (type: string | number) => void,
}

const MissingTypeDialog = extendable(function MissingTypeDialog(props: Props, self: MissingTypeDialogSelf) {
    const {
        open,
        types,
    } = props;

    return (
        <Dialog
            align="left"
            cancelText={translate('sulu_admin.cancel')}
            confirmDisabled={!self.selectedType}
            confirmText={translate('sulu_admin.ok')}
            onCancel={self.handleCancel}
            onConfirm={self.handleConfirm}
            open={open}
            title={translate('sulu_admin.missing_type_dialog_title')}
        >
            <p>{translate('sulu_admin.missing_type_dialog_description')}</p>
            <Form>
                <Form.Field colSpan={6}>
                    <SingleSelect onChange={self.handleTypeChange} value={self.selectedType}>
                        {Object.keys(types).map((key) => (
                            <SingleSelect.Option key={types[key].key} value={types[key].key}>
                                {types[key].title}
                            </SingleSelect.Option>
                        ))}
                    </SingleSelect>
                </Form.Field>
            </Form>
        </Dialog>
    );
}, {
    setup(self) {
        self.handleCancel = () => {
            self.props.onCancel();
        };

        self.handleConfirm = () => {
            self.props.onConfirm(self.selectedType);
        };

        self.handleTypeChange = action((type: string | number) => {
            if (typeof type !== 'string') {
                throw new Error('Only strings are accepted as types! This should not happen and is likely a bug.');
            }

            self.selectedType = type;
        });
    },
    methods: {
        selectedType: undefined,
    },
});

decorate(MissingTypeDialog, {
    selectedType: observable,
});

export default MissingTypeDialog;
