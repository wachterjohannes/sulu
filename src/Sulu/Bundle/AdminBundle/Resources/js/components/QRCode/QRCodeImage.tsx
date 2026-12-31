import React from 'react';
import {extendable} from '../../compat/extendable';
import createQRCode from './createQRCode';

type Props = {
    className?: string,
    size: number,
    value: string,
};

export default extendable(function QRCodeImage({className, size, value}: Props) {
    const modules = createQRCode(value);
    const getPath = (dark: boolean) => modules
        .flatMap((row, rowIndex) => row.map(
            (module, columnIndex) => module === dark ? 'M ' + columnIndex + ' ' + rowIndex + ' l 1 0 0 1 -1 0 Z' : ''
        ))
        .join(' ');

    return (
        <svg
            className={className}
            height={size}
            viewBox={'0 0 ' + modules.length + ' ' + modules.length}
            width={size}
            xmlns="http://www.w3.org/2000/svg"
        >
            <path d={getPath(false)} fill="#FFFFFF" />
            <path d={getPath(true)} fill="#000000" />
        </svg>
    );
}, {defaultProps: {size: 256}});
