import React from 'react';
import log from 'loglevel';
import classNames from 'classnames';
import {translate} from '../../../utils';
import {formatDate, getDayDifference, parseIsoDate} from '../../../utils/Date';
import dateTimeFieldTransformerStyles from './dateTimeFieldTransformer.scss';
import type {FieldTransformer} from '../types';
import type {ReactNode} from 'react';

export type Skin = 'default' | 'light';

type FormattableDate = Date & {format: (format: string) => string};

// subclasses expect an object with a "format" function as they had been written for moment.js
function createFormattableDate(date: Date): FormattableDate {
    const formattableDate = new Date(date);

    return Object.assign(formattableDate, {format: (format: string) => formatDate(formattableDate, format)});
}

export default class DateTimeFieldTransformer implements FieldTransformer {
    transform(value: any, parameters: { [key: string]: any }): ReactNode {
        if (!value) {
            return null;
        }

        let date;

        if (typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value))) {
            const timestamp = Number(value);
            // If timestamp is in seconds (less than 10 digits), convert to milliseconds
            const timestampMs = timestamp < 10000000000 ? timestamp * 1000 : timestamp;
            date = new Date(timestampMs);
        } else {
            date = parseIsoDate(value);
        }

        if (!date || isNaN(date.getTime())) {
            log.error('Invalid date given: "' + value + '". Format needs to be in "ISO 8601" or a valid timestamp.');

            return null;
        }

        const {
            skin = 'default',
            format = 'default',
        }: {
            format?: string,
            skin?: Skin,
        } = parameters || {};

        if (typeof skin !== 'string') {
            log.error(`Transformer parameter "skin" needs to be of type string, ${typeof skin} given.`);

            return null;
        }

        const formattableDate = createFormattableDate(date);
        let formattedDate;
        switch (format){
            case 'relative':
                formattedDate = this.getRelativeDateTime(formattableDate);
                break;
            case 'default_with_seconds':
                formattedDate = this.getDefaultDateTimeWithSeconds(formattableDate);
                break;
            default:
                formattedDate = this.getDefaultDateTime(formattableDate);
                break;
        }

        const className = classNames(
            dateTimeFieldTransformerStyles[skin]
        );
        return (
            <span className={className}>
                {formattedDate}
            </span>
        );
    }

    getRelativeDateTime(date: FormattableDate) {
        const texts: {[days: string]: string} = {
            '-1': translate('sulu_admin.lastDay'),
            '0': translate('sulu_admin.sameDay'),
            '1': translate('sulu_admin.nextDay'),
        };
        const text = texts[getDayDifference(date)];

        return text === undefined ? this.getDefaultDateTime(date) : date.format('[' + text + '] HH:mm');
    }

    getDefaultDateTime(date: FormattableDate): string {
        return date.format('LLL');
    }

    getDefaultDateTimeWithSeconds(date: FormattableDate): string {
        return date.format('L') + ' · ' + date.format('LTS');
    }
}
