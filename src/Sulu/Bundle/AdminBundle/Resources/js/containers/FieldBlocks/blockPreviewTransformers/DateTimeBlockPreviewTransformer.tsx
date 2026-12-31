import React from 'react';
import log from 'loglevel';
import {formatDate, parseDate} from '../../../utils/Date';
import type {ReactNode} from 'react';
import type {BlockPreviewTransformer} from '../types';

const format = 'YYYY-MM-DD';

export default class DateTimeBlockPreviewTransformer implements BlockPreviewTransformer {
    transform(value?: any): ReactNode {
        if (typeof value !== 'string') {
            return null;
        }

        const date = parseDate(value, format);

        if (!date) {
            log.error('Invalid date given: "' + value + '". Format needs to be "' + format + '"');

            return null;
        }

        return <p>{formatDate(date, 'L')}</p>;
    }
}
