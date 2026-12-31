import React from 'react';
import {extendable} from '../../../compat/extendable';
import PhoneComponent from '../../../components/Phone';
import type {FieldTypeProps} from '../../../types';

export default extendable(function Phone(props: FieldTypeProps<string | null | undefined>) {
    const {dataPath, disabled, error, onChange, onFinish, value} = props;

    return (
        <PhoneComponent
            disabled={!!disabled}
            id={dataPath}
            onBlur={onFinish}
            onChange={onChange as (value: string | null | undefined) => void}
            valid={!error}
            value={value}
        />
    );
}, {
    alwaysRenders: true,
});
