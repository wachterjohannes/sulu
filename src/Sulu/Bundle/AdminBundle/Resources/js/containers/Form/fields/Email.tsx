import React from 'react';
import {extendable} from '../../../compat/extendable';
import EmailComponent from '../../../components/Email';
import type {FieldTypeProps} from '../../../types';

export default extendable(function Email(props: FieldTypeProps<string | null | undefined>) {
    const {dataPath, disabled, error, onChange, onFinish, value} = props;

    return (
        <EmailComponent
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
