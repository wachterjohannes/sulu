import locales from './locales';

export type DateLocaleData = {
    comma: string,
    firstDay: number,
    formats: {[token: string]: string},
    /** Start of a part of the day as hours * 100 + minutes, its name in upper and in lower case */
    meridiems: Array<[number, string, string]>,
    months: Array<string>,
    monthsAfterDay: Array<string>,
    shortMonths: Array<string>,
    weekdays: Array<string>,
    zero: number,
};

const listeners: Array<(locale: string) => void> = [];
let currentLocale = 'en';
let currentData: DateLocaleData | undefined;

function parseMeridiems(value: string): Array<[number, string, string]> {
    const [upper, lower = upper] = value.split('/').map((names) => names.split('_'));

    return upper.map((name, index) => {
        const start = parseInt(name) || 0;
        const getName = (text: string) => text.replace(/^\d+/, '');

        return [start, getName(name), getName(lower[index])];
    });
}

function parseLocaleData(value: string): DateLocaleData {
    const [
        months,
        monthsAfterDay,
        shortMonths,
        weekdays,
        firstDay,
        LT,
        L,
        LL,
        LLL,
        LTS,
        meridiems,
        numbers,
    ] = value.split('|');

    const time = LT || 'HH:mm';
    const longDate = LL || 'D MMMM YYYY';

    return {
        comma: numbers?.[1] || ',',
        firstDay: firstDay ? Number(firstDay) : 1,
        formats: {
            L: L || 'DD/MM/YYYY',
            LL: longDate,
            LLL: LLL || longDate + ' ' + time,
            LT: time,
            LTS: LTS || time.replace('mm', 'mm:ss'),
        },
        meridiems: parseMeridiems(meridiems || 'AM_1200PM/am_1200pm'),
        months: months.split('_'),
        monthsAfterDay: (monthsAfterDay || months).split('_'),
        shortMonths: shortMonths
            ? shortMonths.split('_')
            : months.split('_').map((month) => month.substring(0, 3)),
        weekdays: weekdays.split('_'),
        zero: (numbers || '0').charCodeAt(0),
    };
}

export function getDateLocale(): string {
    return currentLocale;
}

export function getDateLocaleData(): DateLocaleData {
    if (!currentData) {
        currentData = parseLocaleData(locales[currentLocale]);
    }

    return currentData;
}

/**
 * Uses the most specific known part of the locale, e.g. "de" for "de-LU", and keeps the current one for unknown languages.
 */
export function setDateLocale(locale: string) {
    const parts = locale.toLowerCase().replace(/_/g, '-').split('-');

    while (parts.length && !Object.hasOwn(locales, parts.join('-'))) {
        parts.pop();
    }

    if (!parts.length) {
        return;
    }

    currentLocale = parts.join('-');
    currentData = undefined;
    listeners.forEach((listener) => listener(currentLocale));
}

/**
 * Calls the listener with the current locale and whenever it changes.
 */
export function observeDateLocale(listener: (locale: string) => void) {
    listeners.push(listener);
    listener(currentLocale);
}
