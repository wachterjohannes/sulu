import React from 'react';
import {extendable} from '../../../compat/extendable';
import PasswordConfirmationComponent from '../../../components/PasswordConfirmation';
import type {FieldTypeProps} from '../types';

interface PasswordConfirmationSelf {
    handleChange: (value?: string | null | undefined) => void,
}

export default extendable(function PasswordConfirmation(
    props: FieldTypeProps<string | null | undefined>,
    self: PasswordConfirmationSelf
) {
    const {disabled, error} = props;

    return <PasswordConfirmationComponent disabled={!!disabled} onChange={self.handleChange} valid={!error} />;
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleChange = (value?: string | null | undefined) => {
            const {onFinish, onChange} = self.props;

            onChange(value);
            onFinish();
        };
    },
});
