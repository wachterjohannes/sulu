import moment from 'moment';
import {
    formatDate,
    getDateLocale,
    getDateLocaleData,
    getDayDifference,
    parseDate,
    parseIsoDate,
    setDateLocale,
} from '../index';
import locales from '../locales';

// compares the results with moment.js, which has been used before and is still used by extensions

const formats = [
    'L', 'LT', 'LTS', 'LL', 'LLL', 'L LT', 'L · LTS', 'MMMM YYYY', 'D MMMM', 'YYYY-MM-DDTHH:mm:ss', 'YYYY-MM-DD',
    'HH:mm:ss',
    '[Today, D] HH:mm', 'D.M.YY H:m:s',
];

const dates = [
    new Date(2024, 0, 1, 0, 0, 0),
    new Date(2024, 1, 29, 3, 5, 9),
    new Date(2023, 2, 2, 4, 59, 59),
    new Date(2023, 3, 3, 9, 0, 0),
    new Date(2023, 4, 21, 10, 30, 1),
    new Date(1999, 5, 22, 11, 29, 0),
    new Date(1970, 6, 12, 11, 30, 0),
    new Date(2031, 7, 13, 12, 0, 0),
    new Date(2031, 8, 23, 12, 30, 0),
    new Date(2025, 9, 30, 15, 45, 0),
    new Date(2025, 10, 5, 17, 0, 0),
    new Date(2026, 11, 31, 23, 19, 30),
    new Date(987, 4, 6, 20, 0, 0),
];

function getMoment(value: Date | string, format: string): Date | undefined {
    const result = moment(value, format);

    return result.isValid() ? result.toDate() : undefined;
}

afterEach(() => {
    setDateLocale('en');
    moment.locale('en');
});

describe.each(Object.keys(locales))('Locale "%s"', (locale) => {
    beforeEach(() => {
        setDateLocale(locale);
        moment.locale(locale);
    });

    test('Know the same locale', () => {
        expect(getDateLocale()).toEqual(moment.locale());
    });

    test('Have the same texts', () => {
        const months = Array.from({length: 12}, (value, month) => moment([2020, month, 1]));
        const localeData = moment.localeData();
        const data = getDateLocaleData();

        expect(data.months).toEqual(months.map((month) => localeData.months(month)));
        expect(data.shortMonths.map((month) => month.substring(0,
            3))).toEqual(months.map((month) => localeData.monthsShort(month).substring(0, 3)));
        expect(data.weekdays).toEqual(localeData.weekdaysMin());
        expect(data.firstDay).toEqual(localeData.firstDayOfWeek());
        expect(data.formats.L).toEqual(localeData.longDateFormat('L'));
        expect(data.formats.LT).toEqual(localeData.longDateFormat('LT'));
    });

    test('Format dates to the same texts', () => {
        for (const format of formats) {
            expect(dates.map((date) => [format, formatDate(date, format)]))
                .toEqual(dates.map((date) => [format, moment(date).format(format)]));
        }

        for (let hour = 0; hour < 24; hour++) {
            const date = new Date(2022, hour % 12, hour + 1, hour, 31);
            expect(formatDate(date, 'LLL')).toEqual(moment(date).format('LLL'));
        }
    });

    test('Parse formatted dates to the same dates', () => {
        for (const format of ['L', 'LT', 'LTS', 'L LT']) {
            const values = dates.map((date) => moment(date).format(format));
            expect(values.map((value) => [format, value, parseDate(value, format)]))
                .toEqual(values.map((value) => [format, value, getMoment(value, format)]));
        }
    });

    test('Parse incomplete, wrong and other inputs to the same dates', () => {
        const values = [
            '', ' ', 'a', 'abc', '1', '12', '123', '1234', '12345678', '1/2', '1.2.', '1-2-3', '31.12.2020',
            '12/31/2020', '30/02/2021',
            '2020-12-31', '2020/12/31', '0/0/0', '1.1.70', '1 1 69', '1/1/20205', '32/13/2020', 'x 5 x 6 x 2021',
            '24:00', '24:01',
            '23:59', '7', '7:5', '7:60', '1200', '07h30', '01/02/2020 13:45', '01/02/2020 24:00', '01/02/2020 foo',
            '-5', '١/٢/٢٠٢٠',
        ];

        for (const format of ['L', 'LT', 'L LT', 'YYYY-MM-DD', 'HH:mm:ss', 'YYYY-MM-DDTHH:mm:ss']) {
            expect(values.map((value) => [format, value, parseDate(value, format)]))
                .toEqual(values.map((value) => [format, value, getMoment(value, format)]));
        }
    });
});

test('Parse the meridiem like moment', () => {
    const values = [
        '9 am', '9 pm', '9 p', '9 P.M.', '9a', '12 am', '12 pm', '12:30 am', '13:00 PM', '13:00 am', '0 pm', 'pm',
        '9:15pm', '9:15 xm',
    ];

    expect(values.map((value) => [value, parseDate(value, 'LT')]))
        .toEqual(values.map((value) => [value, getMoment(value, 'LT')]));
    expect(values.map((value) => [value, parseDate('01/02/2020 ' + value, 'L LT')]))
        .toEqual(values.map((value) => [value, getMoment('01/02/2020 ' + value, 'L LT')]));
});

test.each([
    'en-US', 'de-AT', 'de-LU', 'de_CH', 'EN-gb', 'pt-BR', 'zh', 'zh-Hans-CN', 'zh-CN', 'no', 'nb-NO', 'sr-Latn-RS',
    'tlh', 'xx', 'fil-PH',
])('Find the same locale for "%s"', (locale) => {
    setDateLocale('fr');
    moment.locale('fr');
    setDateLocale(locale);
    moment.locale(locale);

    expect(getDateLocale()).toEqual(moment.locale());
});

test('Parse ISO 8601 dates like moment', () => {
    const values = [
        '2018-03-10T14:09:04+01:00', '2018-03-10T14:09:04+0100', '2018-03-10T14:09:04-05', '2018-03-10T14:09:04Z',
        '2018-03-10T14:09:04',
        '2018-03-10T14:09', '2018-03-10T14', '2018-03-10 14:09:04', '2018-03-10', '2018-03', '20180310T140904Z',
        '20180310',
        '2018-03-10T14:09:04.123456+00:00', '2018-03-10T14:09:04,5Z', '2018-02-30', '2018-13-01',
        '2018-03-10T25:00:00', '2018-03-10T24:00:00',
        '2018-03-10T14:60:00', 'xxx', '', '10.03.2018', '2018-3-1', '2018-03-10T14:09:04 Z', ' 2018-03-10',
        '2018-03-10 ', '2000-02-29',
        '1900-02-29', '2018-03-10T', '0099-01-01', '2018-03-25T02:30:00',
    ];

    expect(values.map((value) => [value, parseIsoDate(value)])).toEqual(values.map((value) => {
        const result = moment(value, moment.ISO_8601);

        return [value, result.isValid() ? result.toDate() : undefined];
    }));
});

test('Parse date objects', () => {
    const date = new Date(2020, 1, 2);

    expect(parseDate(date, 'L')).toEqual(date);
    expect(parseDate(new Date('invalid'), 'L')).toEqual(undefined);
    expect(parseIsoDate(date)).toEqual(date);
    expect(parseIsoDate(moment(date))).toEqual(date);
    expect(formatDate(new Date('invalid'), 'L')).toEqual('Invalid date');
});

test('Count the days between two dates', () => {
    const reference = new Date(2024, 2, 31, 12, 0);

    expect(getDayDifference(new Date(2024, 2, 31, 23, 59), reference)).toEqual(0);
    expect(getDayDifference(new Date(2024, 2, 31, 0, 0), reference)).toEqual(0);
    expect(getDayDifference(new Date(2024, 3, 1, 0, 0), reference)).toEqual(1);
    expect(getDayDifference(new Date(2024, 2, 30, 23, 59), reference)).toEqual(-1);
    expect(getDayDifference(new Date(2024, 1, 29, 23, 59), reference)).toEqual(-31);
    expect(getDayDifference(new Date())).toEqual(0);
});

// the languages the administration is translated to, other languages use the first letters of the month
test.each(['de', 'en', 'fr', 'nl'])('Format short months like moment.js in "%s"', (locale) => {
    setDateLocale(locale);
    moment.locale(locale);

    for (const date of dates) {
        expect(formatDate(date, 'D. MMM YYYY')).toEqual(moment(date).format('D. MMM YYYY'));
        expect(formatDate(date, 'MMM')).toEqual(moment(date).format('MMM'));
    }
});

// the languages the administration is translated to and the variants with own names for the parts of the day
describe.each([
    'ar', 'ar-dz', 'ar-ly', 'ar-ps', 'ar-sa', 'de', 'en', 'fr', 'nl',
])('Names of locale "%s"', (locale) => {
    beforeEach(() => {
        setDateLocale(locale);
        moment.locale(locale);
    });

    test('Use the same names for the parts of the day', () => {
        for (let hour = 0; hour < 24; hour++) {
            for (const format of ['h:mm A', 'h:mm a', 'A']) {
                const date = new Date(2022, 1, 2, hour, 31);
                const value = moment(date).format(format);
                expect([format, formatDate(date, format)]).toEqual([format, value]);
                expect([value, parseDate(value, format)]).toEqual([value, getMoment(value, format)]);
            }
        }
    });

    test('Parse names of months to the same dates', () => {
        const localeData = moment.localeData();
        const names = [
            'March', 'Mar', 'Mär', 'mars', 'MAI', 'Mayo', 'Ma', 'x', '',
            ...dates.flatMap((date) => [
                moment(date).format('MMMM'),
                moment(date).format('D MMMM').replace(/^\S+ /, ''),
                localeData.monthsShort(moment(date)),
            // the short names of "ar-ps" contain digits, which are only found by moment
            ]).filter((name) => !/[٠-٩]/.test(name)),
        ];
        const values = names.flatMap((name) => ['5 ' + name + ' 2024', '5. ' + name.toUpperCase() + ' 24', name,
            name + ' 5, 2024']);

        for (const format of ['D MMMM YYYY', 'D. MMM YYYY', 'MMMM', 'MMMM D, YYYY']) {
            expect(values.map((value) => [format, value, parseDate(value, format)]))
                .toEqual(values.map((value) => [format, value, getMoment(value, format)]));
        }
    });
});
