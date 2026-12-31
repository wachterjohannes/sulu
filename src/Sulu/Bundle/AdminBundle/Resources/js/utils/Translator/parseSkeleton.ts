/**
 * Translates the ICU skeletons of a message ("{price, number, ::currency/EUR}" or "{day, date, ::yMMMd}") to the
 * options of Intl.NumberFormat and Intl.DateTimeFormat.
 */
type NumberOptions = Record<string, any>;

const signs: Record<string, NumberOptions> = {
    'sign-auto': {signDisplay: 'auto'},
    'sign-accounting': {currencySign: 'accounting'},
    'sign-always': {signDisplay: 'always'},
    'sign-accounting-always': {signDisplay: 'always', currencySign: 'accounting'},
    'sign-except-zero': {signDisplay: 'exceptZero'},
    'sign-accounting-except-zero': {signDisplay: 'exceptZero', currencySign: 'accounting'},
    'sign-never': {signDisplay: 'never'},
};
signs['()'] = signs['sign-accounting'];
signs['+!'] = signs['sign-always'];
signs['()!'] = signs['sign-accounting-always'];
signs['+?'] = signs['sign-except-zero'];
signs['()?'] = signs['sign-accounting-except-zero'];
signs['+_'] = signs['sign-never'];

const stems: Record<string, NumberOptions> = {
    'percent': {style: 'percent'},
    '%x100': {style: 'percent', scale: 100},
    'group-off': {useGrouping: false},
    'precision-integer': {maximumFractionDigits: 0},
    'compact-short': {notation: 'compact', compactDisplay: 'short'},
    'compact-long': {notation: 'compact', compactDisplay: 'long'},
    'scientific': {notation: 'scientific'},
    'engineering': {notation: 'engineering'},
    'notation-simple': {notation: 'standard'},
    'unit-width-narrow': {currencyDisplay: 'narrowSymbol', unitDisplay: 'narrow'},
    'unit-width-short': {currencyDisplay: 'code', unitDisplay: 'short'},
    'unit-width-full-name': {currencyDisplay: 'name', unitDisplay: 'long'},
    'unit-width-iso-code': {currencyDisplay: 'symbol'},
};
stems['%'] = stems['percent'];
stems[',_'] = stems['group-off'];
stems['.'] = stems['precision-integer'];
stems['K'] = stems['compact-short'];
stems['KK'] = stems['compact-long'];

function throwUnsupported(pattern: string): never {
    throw new RangeError('The pattern "' + pattern + '" is not supported');
}

// "@@@", "@@+", "@@##", each optionally followed by the rounding priority "r" or "s"
function parseSignificantDigits(pattern: string): NumberOptions {
    const options: NumberOptions = {};

    if (pattern.endsWith('r')) {
        options.roundingPriority = 'morePrecision';
    } else if (pattern.endsWith('s')) {
        options.roundingPriority = 'lessPrecision';
    }

    const match = /^(@*)(\+|#*)[rs]?$/.exec(pattern);
    if (match) {
        const [, minimum, optional] = match;
        if (!minimum) {
            throwUnsupported(pattern);
        }

        options.minimumSignificantDigits = minimum.length;
        if (optional !== '+') {
            options.maximumSignificantDigits = minimum.length + optional.length;
        }
    }

    return options;
}

function parseNumberToken(stem: string, options: Array<string>): NumberOptions {
    const [option] = options;

    if (stem in stems) {
        return Object.assign(
            {},
            stems[stem],
            ...(stem === 'scientific' || stem === 'engineering' ? options.map((sign) => signs[sign]) : [])
        );
    }

    if (stem in signs) {
        return signs[stem];
    }

    switch (stem) {
        case 'currency':
            return {style: 'currency', currency: option};
        case 'measure-unit':
        case 'unit':
            return {style: 'unit', unit: option.replace(/^.*?-/, '')};
        case 'scale':
            return {scale: parseFloat(option)};
        case 'integer-width': {
            const widths = option.match(/[*#]?0+/g) || [];
            if (options.length > 1 || widths.some((width) => !width.startsWith('*'))) {
                throwUnsupported(stem + '/' + options.join('/'));
            }

            return widths.length ? {minimumIntegerDigits: widths[widths.length - 1].length - 1} : {};
        }
    }

    if (/^0+$/.test(stem)) {
        return {minimumIntegerDigits: stem.length};
    }

    // ".00", ".00*", ".##", ".00##"
    const fraction = /^\.(?=.)(0*)(\*|#*)$/.exec(stem);
    if (fraction && stem !== '.*') {
        if (options.length > 1) {
            throwUnsupported(stem + '/' + options.join('/'));
        }

        const [, minimum, optional] = fraction;

        return {
            ...(minimum && {minimumFractionDigits: minimum.length}),
            ...(optional !== '*' && {maximumFractionDigits: minimum.length + optional.length}),
            ...(option === 'w' ? {trailingZeroDisplay: 'stripIfInteger'} : option && parseSignificantDigits(option)),
        };
    }

    if (/^@*(\+|#*)[rs]?$/.test(stem)) {
        return parseSignificantDigits(stem);
    }

    if (stem.startsWith('E')) {
        const match = /^(EE?)(\+[!?])?(0+)$/.exec(stem);
        if (!match) {
            return throwUnsupported(stem);
        }

        return {
            notation: match[1] === 'E' ? 'scientific' : 'engineering',
            ...(match[2] && signs[match[2]]),
            minimumIntegerDigits: match[3].length,
        };
    }

    return {};
}

export function parseNumberSkeleton(skeleton: string): NumberOptions {
    const tokens = skeleton
        .split(/[\t-\r \x85\u200e\u200f\u2028\u2029]/)
        .filter(Boolean)
        .map((token) => token.split('/'));

    if (!skeleton || tokens.some(([, ...options]) => options.includes(''))) {
        throw new SyntaxError('INVALID_NUMBER_SKELETON');
    }

    return Object.assign({}, ...tokens.map(([stem, ...options]) => parseNumberToken(stem, options)));
}

// "j" stands for the hours as they are usual in the locale
function replaceLocaleHour(skeleton: string, locale: string | undefined) {
    let pattern = '';

    for (const [part] of skeleton.matchAll(/j+|[^]/g)) {
        if (part[0] === 'j') {
            const {hourCycle} = new Intl.DateTimeFormat(locale, {hour: 'numeric'}).resolvedOptions();
            const hour = {h11: 'K', h12: 'h', h23: 'H', h24: 'k'}[hourCycle as string] as string;
            const period = 'hK'.includes(hour)
                ? 'a'.repeat(part.length < 3 ? 1 : 3 + ((part.length - 1) >> 1))
                : '';

            pattern = hour.repeat(part.length % 2 ? 1 : 2) + pattern + period;
        } else {
            pattern += part === 'J' ? 'H' : part;
        }
    }

    return pattern;
}

const digits = ['numeric', '2-digit'];
const hourCycles = {h: 'h12', H: 'h23', K: 'h11', k: 'h24'};

export function parseDateTimeSkeleton(skeleton: string, locale: string | undefined): Intl.DateTimeFormatOptions {
    const options: Record<string, any> = {};
    // a field is only recognized outside of quotes
    // eslint-disable-next-line max-len
    const fields = /(?:[Eec]{1,6}|G{1,5}|[Qq]{1,5}|[yYur]+|U{1,5}|[ML]{1,5}|d{1,2}|D{1,3}|F|[abB]{1,5}|[hkHK]{1,2}|w{1,2}|W|m{1,2}|s{1,2}|[zZOvVxX]{1,4})(?=([^']*'[^']*')*[^']*$)/g;

    for (const [field] of replaceLocaleHour(skeleton, locale).matchAll(fields)) {
        const {length} = field;

        switch (field[0]) {
            case 'G':
                options.era = length === 4 ? 'long' : length === 5 ? 'narrow' : 'short';
                break;
            case 'y':
                options.year = length === 2 ? '2-digit' : 'numeric';
                break;
            case 'M':
            case 'L':
                options.month = [...digits, 'short', 'long', 'narrow'][length - 1];
                break;
            case 'd':
                options.day = digits[length - 1];
                break;
            case 'E':
                options.weekday = length === 5 ? 'narrow' : 'short';
                break;
            case 'e':
            case 'c':
                options.weekday = ['short', 'long', 'narrow'][length - 4] || throwUnsupported(field);
                break;
            case 'a':
                options.hour12 = true;
                break;
            case 'h':
            case 'H':
            case 'K':
            case 'k':
                options.hourCycle = hourCycles[field[0]];
                options.hour = digits[length - 1];
                break;
            case 'm':
                options.minute = digits[length - 1];
                break;
            case 's':
                options.second = digits[length - 1];
                break;
            case 'z':
                options.timeZoneName = length < 4 ? 'short' : 'long';
                break;
            default:
                throwUnsupported(field);
        }
    }

    return options;
}
