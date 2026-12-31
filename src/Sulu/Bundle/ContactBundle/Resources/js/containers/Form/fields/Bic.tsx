import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import BicComponent from '../../../components/Bic';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';

export default extendable(function Bic({
    dataPath,
    disabled,
    error,
    onChange,
    onFinish,
    value,
}: FieldTypeProps<string | null | undefined>) {
    return (
        <BicComponent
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
