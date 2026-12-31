import React from 'react';
import {extendable} from '../../../compat/extendable';
import QRCodeComponent from '../../../components/QRCode';
import type {FieldTypeProps} from '../types';

interface InputSelf {
    handleBlur: () => void,
}

export default extendable(function Input(props: FieldTypeProps<string | null | undefined>, self: InputSelf) {
    const {
        dataPath,
        error,
        disabled,
        onChange,
        value,
    } = props;

    return (
        <QRCodeComponent
            disabled={!!disabled}
            id={dataPath}
            onBlur={self.handleBlur}
            onChange={onChange as (value: string | null | undefined) => void}
            valid={!error}
            value={value}
        />
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleBlur = () => {
            self.props.onFinish();
        };
    },
});
