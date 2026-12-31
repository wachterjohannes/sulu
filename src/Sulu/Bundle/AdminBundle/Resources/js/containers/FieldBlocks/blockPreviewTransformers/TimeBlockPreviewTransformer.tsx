import React from 'react';
import log from 'loglevel';
import {formatDate, parseDate} from '../../../utils/Date';
import type {ReactNode} from 'react';
import type {BlockPreviewTransformer} from '../types';

const format = 'HH:mm:ss';

export default class TimeBlockPreviewTransformer implements BlockPreviewTransformer {
    transform(value?: any): ReactNode {
        if (typeof value !== 'string') {
            return null;
        }
        const date = parseDate(value, format);

        if (!date) {
            log.error('Invalid time given: "' + value + '". Format needs to be "' + format + '"');

            return null;
        }

        return <p>{formatDate(date, 'LT')}</p>;
    }
}
