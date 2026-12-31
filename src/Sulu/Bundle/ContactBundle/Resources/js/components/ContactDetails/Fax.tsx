import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Phone as PhoneComponent} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import Field from './Field';
import type {ReactNode} from 'react';
import type {FormFieldTypes} from 'sulu-admin-bundle/types';

type Props = {
    fax: string | null | undefined,
    index: number,
    onBlur: () => void,
    onFaxChange: (index: number, fax?: string | null | undefined) => void,
    onRemove: (index: number) => void,
    onTypeChange: (index: number, type: number) => void,
    type: number,
};

interface FaxSelf {
    handleFaxChange: (fax?: string | null | undefined) => void,
}

const FaxField = extendable(function Fax(props: Props, self: FaxSelf): ReactNode {
    const {fax, index, onBlur, onRemove, onTypeChange, type} = props;

    return (
        <Field
            index={index}
            label={translate('sulu_contact.fax')}
            onRemove={onRemove}
            onTypeChange={onTypeChange}
            type={type}
            types={FaxField.types}
        >
            <PhoneComponent onBlur={onBlur} onChange={self.handleFaxChange} value={fax} />
        </Field>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleFaxChange = (fax?: string | null | undefined) => {
            const {index, onFaxChange} = self.props;

            onFaxChange(index, fax);
        };
    },
    statics: {
        types: [] as FormFieldTypes,
    },
});

export default FaxField;
