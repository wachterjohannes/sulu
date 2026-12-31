import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Email as EmailComponent} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import Field from './Field';
import type {ReactNode} from 'react';
import type {FormFieldTypes} from 'sulu-admin-bundle/types';

type Props = {
    email: string | null | undefined,
    index: number,
    onBlur: () => void,
    onEmailChange: (index: number, email?: string | null | undefined) => void,
    onRemove: (index: number) => void,
    onTypeChange: (index: number, type: number) => void,
    type: number,
};

interface EmailSelf {
    handleEmailChange: (email?: string | null | undefined) => void,
}

const EmailField = extendable(function Email(props: Props, self: EmailSelf): ReactNode {
    const {email, index, onBlur, onRemove, onTypeChange, type} = props;

    return (
        <Field
            index={index}
            label={translate('sulu_contact.email')}
            onRemove={onRemove}
            onTypeChange={onTypeChange}
            type={type}
            types={EmailField.types}
        >
            <EmailComponent onBlur={onBlur} onChange={self.handleEmailChange} value={email} />
        </Field>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleEmailChange = (email?: string | null | undefined) => {
            const {index, onEmailChange} = self.props;

            onEmailChange(index, email);
        };
    },
    statics: {
        types: [] as FormFieldTypes,
    },
});

export default EmailField;
