import log from 'loglevel';
import {formatDate, parseDate} from '../../../utils/Date';
import type {ReactNode} from 'react';
import type {FieldTransformer} from '../types';

const format = 'HH:mm:ss';

export default class TimeFieldTransformer implements FieldTransformer {
    transform(value?: any): ReactNode {
        if (!value) {
            return null;
        }

        const date = parseDate(value, format);

        if (!date) {
            log.error('Invalid time given: "' + value + '". Format needs to be "' + format + '"');

            return null;
        }

        return formatDate(date, 'LT');
    }
}
