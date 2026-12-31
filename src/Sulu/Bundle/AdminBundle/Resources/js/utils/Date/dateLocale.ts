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

/** Returns the names Intl uses for the months or the weekdays. */
function getIntlNames(locale: string, type: 'month' | 'weekday', options: Intl.DateTimeFormatOptions): Array<string> {
    const format = new Intl.DateTimeFormat(locale, {...options, calendar: 'gregory', timeZone: 'UTC'});

    return Array.from({length: type === 'month' ? 12 : 7}, (value, index) => {
        // the first of January 2023 is a Sunday
        const date = Date.UTC(2023, type === 'month' ? index : 0, type === 'month' ? 1 : index + 1);

        return options.day
            ? format.formatToParts(date).find((part) => part.type === type)?.value || ''
            : format.format(date);
    });
}

function getWeekdays(locale: string, value: string): Array<string> {
    if (value === 'narrow') {
        return getIntlNames(locale, 'weekday', {weekday: 'narrow'});
    }

    return value
        ? value.split('_')
        : getIntlNames(locale, 'weekday', {weekday: 'short'}).map((weekday) => weekday.substring(0, 2));
}

function parseLocaleData(locale: string): DateLocaleData {
    const [
        monthNames,
        monthNamesAfterDay,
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
    ] = locales[locale].split('|');

    const months = monthNames ? monthNames.split('_') : getIntlNames(locale, 'month', {month: 'long'});
    const monthsAfterDay = monthNamesAfterDay === 'day'
        ? getIntlNames(locale, 'month', {day: 'numeric', month: 'long'})
        : monthNamesAfterDay && monthNamesAfterDay.split('_');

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
        months,
        monthsAfterDay: monthsAfterDay || months,
        shortMonths: shortMonths
            ? shortMonths.split('_')
            : months.map((month) => month.substring(0, 3)),
        weekdays: getWeekdays(locale, weekdays),
        zero: (numbers || '0').charCodeAt(0),
    };
}

export function getDateLocale(): string {
    return currentLocale;
}

export function getDateLocaleData(): DateLocaleData {
    if (!currentData) {
        currentData = parseLocaleData(currentLocale);
    }

    return currentData;
}

/**
 * Uses the most specific known part of the locale, e.g. "de" for "de-LU", and keeps the current one for unknown
 * languages.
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
