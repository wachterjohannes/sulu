import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import ContactDetailsComponent from '../../../components/ContactDetails';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {ContactDetailsValue} from '../../../components/ContactDetails/types';

export default extendable(function ContactDetails({onChange, onFinish, value}: FieldTypeProps<ContactDetailsValue>) {
    return (
        <ContactDetailsComponent onBlur={onFinish} onChange={onChange} value={value !== null ? value : undefined} />
    );
}, {
    alwaysRenders: true,
});
