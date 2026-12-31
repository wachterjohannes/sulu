import {formatDate} from '../../utils/Date';
import type {CalendarDate} from './types';

/** The constructor of "Date" adds 1900 to the years from 0 to 99. */
export const createDate = (year: number, month: number, day: number): Date => {
    const date = new Date(2000, 0, 1);
    date.setFullYear(year, month, day);

    return date;
};

/** Uses the last day of the resulting month if it is shorter. */
export const addMonths = (date: Date, amount: number): Date => {
    const result = new Date(date);
    result.setDate(1);
    result.setMonth(result.getMonth() + amount);
    const lastDay = createDate(result.getFullYear(), result.getMonth() + 1, 0).getDate();
    result.setDate(Math.min(date.getDate(), lastDay));

    return result;
};

/** A month or a year can be selected if at least one of its days is valid. */
export const hasValidDate = (firstDay: Date, lastDay: Date, isValidDate: (date: Date) => boolean): boolean => {
    for (const date = new Date(lastDay); date >= firstDay; date.setDate(date.getDate() - 1)) {
        if (isValidDate(new Date(date))) {
            return true;
        }
    }

    return false;
};

/** The format of moment if none is passed, e.g. "2020-01-31T23:59:00+01:00". */
const formatIso = (date: Date): string => {
    const offset = -date.getTimezoneOffset();
    const time = new Date(Math.abs(offset) * 60000).toISOString().substring(11, 16);

    return formatDate(date, 'YYYY-MM-DD[T]HH:mm:ss') + (offset < 0 ? '-' : '+') + time;
};

export const createCalendarDate = (value: Date): CalendarDate => {
    const date = new Date(value);

    return Object.assign(date, {
        clone: () => createCalendarDate(date),
        format: (format?: string) => format ? formatDate(date, format) : formatIso(date),
        isValid: () => !isNaN(date.getTime()),
        toDate: () => new Date(date),
    });
};
