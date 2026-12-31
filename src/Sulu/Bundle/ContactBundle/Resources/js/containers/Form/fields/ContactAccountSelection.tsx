import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import ContactAccountSelectionComponent from '../../ContactAccountSelection';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';

type Self = {
    handleChange: (value: Array<string>) => void,
    handleItemClick: (itemId: string) => void,
};

export default extendable(function ContactAccountSelection(
    {disabled, value}: FieldTypeProps<Array<string>>,
    self: Self
) {
    return (
        <ContactAccountSelectionComponent
            disabled={disabled === null ? undefined : disabled}
            onChange={self.handleChange}
            onItemClick={self.handleItemClick}
            value={value === null ? undefined : value}
        />
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleChange = (value) => {
            const {onChange, onFinish} = self.props;

            onChange(value);
            onFinish();
        };

        self.handleItemClick = (itemId) => {
            const {router} = self.props;

            if (!router || !itemId) {
                return;
            }

            router.navigate(
                itemId.startsWith('c') ? 'sulu_contact.contact_edit_form' : 'sulu_contact.account_edit_form',
                {id: itemId.substr(1)}
            );
        };
    },
});
