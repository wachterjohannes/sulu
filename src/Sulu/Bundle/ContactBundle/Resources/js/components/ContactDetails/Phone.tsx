import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Phone as PhoneComponent} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import Field from './Field';
import type {ReactNode} from 'react';
import type {FormFieldTypes} from 'sulu-admin-bundle/types';

type Props = {
    index: number,
    onBlur: () => void,
    onPhoneChange: (index: number, phone?: string | null | undefined) => void,
    onRemove: (index: number) => void,
    onTypeChange: (index: number, type: number) => void,
    phone: string | null | undefined,
    type: number,
};

interface PhoneSelf {
    handlePhoneChange: (phone?: string | null | undefined) => void,
}

const PhoneField = extendable(function Phone(props: Props, self: PhoneSelf): ReactNode {
    const {index, onBlur, onRemove, onTypeChange, phone, type} = props;

    return (
        <Field
            index={index}
            label={translate('sulu_contact.phone')}
            onRemove={onRemove}
            onTypeChange={onTypeChange}
            type={type}
            types={PhoneField.types}
        >
            <PhoneComponent onBlur={onBlur} onChange={self.handlePhoneChange} value={phone} />
        </Field>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handlePhoneChange = (phone?: string | null | undefined) => {
            const {index, onPhoneChange} = self.props;

            onPhoneChange(index, phone);
        };
    },
    statics: {
        types: [] as FormFieldTypes,
    },
});

export default PhoneField;
