import {getDateLocale, getDateLocaleData} from './dateLocale';
import type {DateLocaleData} from './dateLocale';

export const tokenRegExp = /\[[^\]]*\]|YYYY|YY|Y|MMMM|MMM|MM|M|Do|DD|D|HH|H|hh|h|mm|m|ss|s|A|a|[^]/g;

const pad = (value: number, length: number = 2) => String(value).padStart(length, '0');

/**
 * Replaces the tokens for localized formats (e.g. "L" for the date) by the format of the current locale.
 */
export function expandFormat(format: string): string {
    const {formats} = getDateLocaleData();

    return format.replace(/\[[^\]]*\]|LTS|LT|LLL|LL|L/g, (token) => formats[token] || token);
}

function getShortMonth(date: Date): string {
    return new Intl.DateTimeFormat([getDateLocale(), 'en'], {month: 'short'}).format(date);
}

function getMeridiem({meridiems}: DateLocaleData, date: Date, lowerCase: boolean) {
    const time = date.getHours() * 100 + date.getMinutes();
    const meridiem = meridiems.filter(([start]) => start <= time).pop() || meridiems[0];

    return meridiem[lowerCase ? 2 : 1];
}

function isMonthOfDay(format: string) {
    // Lithuanian is the only language which has a different form for the month and writes it in front of the day
    return /D[^M]*MMMM/.test(format) || (getDateLocale() === 'lt' && /MMMM[^Y]*D/.test(format));
}

function getOrdinal(day: number) {
    // Northern Kurdish is the only language with an ordinal which is not the same for all days
    return day + (/^[^1]?[23]$/.test(String(day)) ? 'yê' : 'ê');
}

/**
 * The result equals the one of moment(date).format(format) in the current locale.
 */
export default function formatDate(date: Date, format: string): string {
    if (isNaN(date.getTime())) {
        return 'Invalid date';
    }

    const localeData = getDateLocaleData();
    const {comma, months, monthsAfterDay, zero} = localeData;
    const expandedFormat = expandFormat(format);
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();
    const hours = date.getHours();

    const replacements: {[token: string]: () => string | number} = {
        A: () => getMeridiem(localeData, date, false),
        a: () => getMeridiem(localeData, date, true),
        D: () => day,
        DD: () => pad(day),
        Do: () => getOrdinal(day),
        H: () => hours,
        HH: () => pad(hours),
        h: () => hours % 12 || 12,
        hh: () => pad(hours % 12 || 12),
        M: () => month + 1,
        MM: () => pad(month + 1),
        MMM: () => getShortMonth(date),
        MMMM: () => (isMonthOfDay(expandedFormat) ? monthsAfterDay : months)[month],
        m: () => date.getMinutes(),
        mm: () => pad(date.getMinutes()),
        s: () => date.getSeconds(),
        ss: () => pad(date.getSeconds()),
        Y: () => year,
        YY: () => pad(year % 100),
        YYYY: () => pad(year, 4),
    };

    return expandedFormat
        .replace(tokenRegExp, (token) => token in replacements
            ? String(replacements[token]())
            : token.replace(/^\[([^]*)\]$/, '$1')
        )
        .replace(/[\d,]/g, (character) => character === ','
            ? comma
            : String.fromCharCode(zero + Number(character))
        );
}
