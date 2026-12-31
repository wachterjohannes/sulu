import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Icon} from 'sulu-admin-bundle/components';
import MimeTypeMapper from './MimeTypeMapper';
import mimeTypeIndicatorStyles from './mimeTypeIndicator.scss';
import type {CSSProperties} from 'react';

type Props = {
    height?: number,
    iconSize?: number,
    mimeType: string,
    width?: number,
};

export default extendable(function MimeTypeIndicator({height, iconSize, mimeType, width}: Props) {
    const {
        icon,
        backgroundColor,
    } = MimeTypeMapper.get(mimeType);
    const mimeTypeStyles: CSSProperties = {
        color: '#fff',
        fontSize: iconSize,
        backgroundColor,
    };

    if (width) {
        mimeTypeStyles.width = width;
    }

    if (height) {
        mimeTypeStyles.height = height;
    }

    return (
        <div
            className={mimeTypeIndicatorStyles.mimeTypeIndicator}
            style={mimeTypeStyles}
        >
            <Icon name={icon} />
        </div>
    );
}, {
    defaultProps: {
        iconSize: 52,
    },
});
