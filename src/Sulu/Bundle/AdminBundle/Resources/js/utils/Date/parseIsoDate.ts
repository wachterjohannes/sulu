const isoRegExp = new RegExp(
    '^\\s*([+-]\\d{6}|\\d{4})(?:-?(\\d\\d)(?:-?(\\d\\d))?)?'
    + '(?:[T ](\\d\\d)(?::?(\\d\\d)(?::?(\\d\\d)(?:[.,](\\d+))?)?)?(?:\\s*(Z)|([+-])(\\d\\d):?(\\d\\d)?)?)?$'
);

/**
 * Parses calendar dates in the ISO 8601 format, without a time zone they are local dates. Returns undefined for
 * everything
 * else.
 */
export default function parseIsoDate(value: any): Date | undefined {
    if (value && typeof value === 'object') {
        const date = new Date(value.valueOf());

        return isNaN(date.getTime()) ? undefined : date;
    }

    const match = String(value).match(isoRegExp);

    if (!match) {
        return undefined;
    }

    const [, year, , , , , , fraction = '0', utc, sign, offsetHours, offsetMinutes] = match;
    const [month = 1, day = 1, hours = 0, minutes = 0, seconds = 0] = match.slice(2, 7)
        .map((part) => part === undefined ? undefined : Number(part));

    const isInRange = month > 0 && month < 13
        && day > 0 && day <= new Date(Date.UTC(2000 + Number(year) % 400, month, 0)).getUTCDate()
        && (hours < 24 || (hours === 24 && !minutes && !seconds && !Number(fraction)))
        && minutes < 60
        && seconds < 60;

    if (!isInRange) {
        return undefined;
    }

    const milliseconds = Math.floor(Number('0.' + fraction) * 1000);
    const date = new Date(2000, 0, 1);

    if (utc || sign) {
        date.setUTCFullYear(Number(year), month - 1, day);
        date.setUTCHours(hours, minutes, seconds, milliseconds);

        const offset = Number(offsetHours || 0) * 60 + Number(offsetMinutes || 0);

        return new Date(date.getTime() - (sign === '-' ? -1 : 1) * offset * 60000);
    }

    date.setFullYear(Number(year), month - 1, day);
    date.setHours(hours, minutes, seconds, milliseconds);

    return date;
}
