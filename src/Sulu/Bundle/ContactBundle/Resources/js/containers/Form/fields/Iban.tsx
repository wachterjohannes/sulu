import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import IbanComponent from '../../../components/Iban';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';

export default extendable(function Iban({
    dataPath,
    disabled,
    error,
    onChange,
    onFinish,
    value,
}: FieldTypeProps<string | null | undefined>) {
    return (
        <IbanComponent
            disabled={!!disabled}
            id={dataPath}
            onBlur={onFinish}
            onChange={onChange}
            valid={!error}
            value={value}
        />
    );
}, {
    alwaysRenders: true,
});
