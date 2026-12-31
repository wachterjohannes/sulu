import {getDateLocale, getDateLocaleData} from './dateLocale';
import {expandFormat, tokenRegExp} from './formatDate';

const units: {[token: string]: number} = {Y: 0, M: 1, D: 2, H: 3, h: 3, m: 4, s: 5};

function normalizeNumbers(value: string): string {
    const {comma, zero} = getDateLocaleData();

    return value.replace(/[^]/g, (character) => {
        const number = character.charCodeAt(0) - zero;

        return character === comma ? ',' : number >= 0 && number < 10 ? String(number) : character;
    });
}

function getAlternatives(values: Array<string>): RegExp {
    return new RegExp(
        [...values]
            .sort((value1, value2) => value2.length - value1.length)
            .map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
            .join('|'),
        'i'
    );
}

// one word, or up to three Arabic ones
const wordRegExp = new RegExp(
    '\\d*[\'a-z\\u00A0-\\u05FF\\u0700-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFF07\\uFF10-\\uFFEF]+'
    + '|[\\u0600-\\u06FF/]+(\\s*?[\\u0600-\\u06FF]+){1,2}',
    'i'
);

/** Any word is taken as the name of a month, only German, French and Dutch ignore the unknown ones. */
function getMonthRegExp(names: Array<string>): RegExp {
    const [language] = getDateLocale().split('-');

    if (!['de', 'fr', 'nl'].includes(language)) {
        return wordRegExp;
    }

    const allowedNames = names.map((name) => name.replace('.', ''));
    if (language === 'de') {
        allowedNames.push(...names.map((name) => name.substring(0, 3)));
    }

    // only French allows other characters in front of the month
    return new RegExp((language === 'fr' ? '' : '^') + '(' + getAlternatives(allowedNames).source + ')\\.?', 'i');
}

function parseMonth(value: string, names: Array<string>): number {
    const text = value.toLowerCase();

    const getIndex = (length?: number) => names.findIndex(
        (name) => text.startsWith(name.replace('.', '').substring(0, length))
    );
    const index = getIndex();

    // the short German names
    return index < 0 && getDateLocale().startsWith('de') ? getIndex(3) : index;
}

function getMeridiemRegExp(): RegExp {
    const {meridiems} = getDateLocaleData();
    const [[, before], [, after]] = meridiems;

    return meridiems.length === 2 && before.length === 2 && before[1] === after[1]
        // a single letter is enough for "AM" and "PM"
        ? new RegExp('[' + before[0] + after[0] + ']\\.?' + after[1] + '?\\.?', 'i')
        : getAlternatives(meridiems.flatMap(([, upper, lower]) => [upper, lower]));
}

function applyMeridiem(hours: number, value: string): number {
    const {meridiems} = getDateLocaleData();
    const normalizedValue = value.toLowerCase();
    const hours12 = hours === 12 ? 0 : hours;
    const matches = (names: Array<string>) => names.some((name) => name.toLowerCase() === normalizedValue)
        || (names[0].length === 2 && names[0][0].toLowerCase() === normalizedValue[0] && meridiems.length === 2
            && meridiems[0][1][0] !== meridiems[1][1][0]);

    const isInMeridiem = meridiems.some(([start, ...names], index) => {
        const end = index + 1 < meridiems.length ? meridiems[index + 1][0] : 2400;

        return matches(names) && start < (hours12 + 1) * 100 && hours12 * 100 < end;
    });

    return hours12 > 12 || isInMeridiem ? hours12 : hours12 + 12;
}

/**
 * Parses as forgiving as moment(value, format): separators are optional, missing parts of the date are taken from
 * today and
 * missing parts of the time are zero. Returns undefined for an invalid date.
 */
export default function parseDate(value: any, format: string): Date | undefined {
    if (value instanceof Date) {
        return isNaN(value.getTime()) ? undefined : new Date(value);
    }

    const parts: Array<number | undefined> = [];
    let rest = normalizeNumbers(String(value));
    let meridiem: string | undefined;
    let empty = true;
    let valid = true;

    for (const token of expandFormat(format).match(tokenRegExp) || []) {
        const unit = units[token[0]];
        const isMonthName = token === 'MMM' || token === 'MMMM';
        const {months, monthsAfterDay, shortMonths} = getDateLocaleData();
        const names = [...months, ...monthsAfterDay, ...shortMonths].map((name) => name.toLowerCase());

        const regExp = token === 'A' || token === 'a'
            ? getMeridiemRegExp()
            : isMonthName
                ? getMonthRegExp(names)
                : unit === undefined
                    ? getAlternatives([token.replace(/^\[([^]*)\]$/, '$1')])
                    : token === 'YYYY' ? /\d{1,4}/ : token === 'Y' ? /[+-]?\d+/ : /\d\d?/;

        const match = rest.match(regExp);

        if (!match || !match[0]) {
            continue;
        }

        const text = match[0];
        rest = rest.slice(match.index! + text.length);

        if (token === 'A' || token === 'a') {
            meridiem = text;
            empty = false;
        } else if (isMonthName) {
            parts[1] = parseMonth(text, names) % 12;
            empty = false;
        } else if (unit !== undefined) {
            const number = parseInt(text);

            parts[unit] = unit === 1
                ? number - 1
                : unit === 0 && token !== 'Y' && text.length === 2
                    ? number + (number > 68 ? 1900 : 2000)
                    : number;
            empty = false;
        }
    }

    if (meridiem) {
        valid = parts.length > 0;
        parts[3] = parts[3] === undefined ? undefined : applyMeridiem(parts[3], meridiem);
    }

    if (empty || !valid) {
        return undefined;
    }

    const now = new Date();
    const today = [now.getFullYear(), now.getMonth(), now.getDate()];

    for (let unit = 0; unit < 3 && parts[unit] === undefined; unit++) {
        parts[unit] = today[unit];
    }

    const [year = 0, month = 0, day = 1, hours = 0, minutes = 0, seconds = 0] = parts;
    const date = new Date(2000, 0, 1);
    date.setFullYear(year, month, day);

    const isInRange = month >= 0 && month < 12
        && day > 0 && date.getDate() === day
        && (hours < 24 || (hours === 24 && !minutes && !seconds))
        && minutes < 60
        && seconds < 60;

    if (!isInRange) {
        return undefined;
    }

    date.setHours(hours, minutes, seconds, 0);

    return date;
}
