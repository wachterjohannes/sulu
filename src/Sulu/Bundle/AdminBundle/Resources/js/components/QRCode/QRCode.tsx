import React, {Fragment} from 'react';
import QRCodeComponent from 'react-qr-code';
import {extendableGeneric} from '../../compat/extendable';
import Input from '../Input';
import qrCodeStyles from './qrcode.scss';
import type {QRCodeProps} from './types';

export default extendableGeneric(function QRCode<T extends string | number | null | undefined>(props: QRCodeProps<T>) {
    return (
        <Fragment>
            <Input {...props} />
            <QRCodeComponent
                className={qrCodeStyles.qrcode}
                value={props.value ? String(props.value) : ''}
                viewBox="0 0 256 256"
            />
        </Fragment>
    );
});
