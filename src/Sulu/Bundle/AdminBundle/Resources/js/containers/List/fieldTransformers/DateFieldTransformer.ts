import log from 'loglevel';
import {formatDate, parseDate} from '../../../utils/Date';
import type {ReactNode} from 'react';
import type {FieldTransformer} from '../types';

const format = 'YYYY-MM-DD';

export default class DateFieldTransformer implements FieldTransformer {
    transform(value?: any): ReactNode {
        if (!value) {
            return null;
        }

        const date = parseDate(value, format);

        if (!date) {
            log.error('Invalid date given: "' + value + '". Format needs to be "' + format + '"');

            return null;
        }

        return formatDate(date, 'L');
    }
}
