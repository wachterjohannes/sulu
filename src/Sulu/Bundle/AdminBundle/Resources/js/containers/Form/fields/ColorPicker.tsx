import React from 'react';
import {extendable} from '../../../compat/extendable';
import ColorPickerComponent from '../../../components/ColorPicker';
import type {FieldTypeProps} from '../../../types';

export default extendable(function ColorPicker(props: FieldTypeProps<string | null | undefined>) {
    const {dataPath, disabled, error, onChange, onFinish, value} = props;

    return (
        <ColorPickerComponent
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
