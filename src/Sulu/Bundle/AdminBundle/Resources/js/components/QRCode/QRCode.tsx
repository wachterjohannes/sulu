import React, {Fragment} from 'react';
import {extendableGeneric} from '../../compat/extendable';
import Input from '../Input';
import QRCodeImage from './QRCodeImage';
import qrCodeStyles from './qrcode.scss';
import type {QRCodeProps} from './types';

export default extendableGeneric(function QRCode<T extends string | number | null | undefined>(props: QRCodeProps<T>) {
    return (
        <Fragment>
            <Input {...props} />
            <QRCodeImage
                className={qrCodeStyles.qrcode}
                value={props.value ? String(props.value) : ''}
            />
        </Fragment>
    );
});
