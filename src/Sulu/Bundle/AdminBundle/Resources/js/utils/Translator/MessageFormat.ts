import {parseDateTimeSkeleton, parseNumberSkeleton} from './parseSkeleton';

/**
 * ICU messages with the syntax and the results of the package intl-messageformat:
 * https://unicode-org.github.io/icu/userguide/format_parse/messages/
 */
type FormatOptions = Record<string, any>;

type MessageElement =
    | string
    | {type: 'pound'}
    | {name: string, type: 'argument'}
    | {name: string, options: FormatOptions | undefined, type: 'date' | 'number'}
    | {children: Array<MessageElement>, name: string, type: 'tag'}
    | {
        choices: Record<string, Array<MessageElement>>,
        name: string,
        offset: number,
        type: 'plural' | 'select' | 'selectordinal',
    };

const dateStyles = {
    short: {month: 'numeric', day: 'numeric', year: '2-digit'},
    medium: {month: 'short', day: 'numeric', year: 'numeric'},
    long: {month: 'long', day: 'numeric', year: 'numeric'},
    full: {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'},
};

const mediumTime = {hour: 'numeric', minute: 'numeric', second: 'numeric'};
const longTime = {...mediumTime, timeZoneName: 'short'};

const styles: Record<string, Record<string, FormatOptions>> = {
    number: {
        integer: {maximumFractionDigits: 0},
        currency: {style: 'currency'},
        percent: {style: 'percent'},
    },
    date: dateStyles,
    time: {
        short: {hour: 'numeric', minute: 'numeric'},
        medium: mediumTime,
        long: longTime,
        full: longTime,
    },
};

const spaces = /[\t-\r \x85\u200e\u200f\u2028\u2029]*/y;
const identifier = /[^\p{White_Space}\p{Pattern_Syntax}]*/uy;
const integer = /[+-]?\d+/y;
// the characters of the names of custom elements, but upper case letters are allowed as well
// eslint-disable-next-line max-len, no-misleading-character-class
const tagName = /[a-zA-Z][-.\w\xb7\xc0-\xd6\xd8-\xf6\xf8-\u037d\u037f-\u1fff\u200c\u200d\u203f\u2040\u2070-\u218f\u2c00-\u2fef\u3001-\ud7ff\uf900-\ufdcf\ufdf0-\ufffd\u{10000}-\u{effff}]*/uy;
// an apostrophe only starts a quoted text in front of a character of the syntax
const quote = /'(?:'|([{}<>](?:[^']|'')*)'?)/y;
const quoteInPlural = /'(?:'|([{}<>#](?:[^']|'')*)'?)/y;
const argumentStyle = /(?:[^'}]|'[^']*')*/y;

class MessageParser {
    message: string;
    locale: string | undefined;
    position = 0;

    constructor(message: string, locale: string | undefined) {
        this.message = message;
        this.locale = locale;
    }

    fail(error: string): never {
        throw new SyntaxError(error);
    }

    match(pattern: RegExp) {
        pattern.lastIndex = this.position;
        const match = pattern.exec(this.message);
        if (match) {
            this.position = pattern.lastIndex;
        }

        return match;
    }

    read(pattern: RegExp): string {
        return this.match(pattern)?.[0] || '';
    }

    skip(text: string): boolean {
        const found = this.message.startsWith(text, this.position);
        if (found) {
            this.position += text.length;
        }

        return found;
    }

    parse(nested: boolean = false, inPlural: boolean = false, inTag: boolean = false): Array<MessageElement> {
        const {message} = this;
        const elements: Array<MessageElement> = [];

        while (this.position < message.length) {
            const char = message[this.position];
            const next = message[this.position + 1] || '';

            if (char === '{') {
                elements.push(this.parseArgument(inTag));
            } else if (char === '}' && nested) {
                break;
            } else if (char === '#' && inPlural) {
                this.position++;
                elements.push({type: 'pound'});
            } else if (char === '<' && next === '/') {
                if (!inTag) {
                    this.fail('UNMATCHED_CLOSING_TAG');
                }
                break;
            } else if (char === '<' && /[a-z]/i.test(next)) {
                elements.push(this.parseTag(inPlural));
            } else {
                const quoted = this.match(inPlural ? quoteInPlural : quote);
                if (quoted) {
                    elements.push(quoted[1]?.replaceAll('\'\'', '\'') || '\'');
                } else {
                    this.position++;
                    elements.push(char);
                }
            }
        }

        return joinTexts(elements);
    }

    parseTag(inPlural: boolean): MessageElement {
        this.position++;
        const name = this.read(tagName);
        this.read(spaces);

        if (this.skip('/>')) {
            return '<' + name + '/>';
        }

        if (!this.skip('>')) {
            this.fail('INVALID_TAG');
        }

        const children = this.parse(true, inPlural, true);
        if (!this.skip('</')) {
            this.fail('UNCLOSED_TAG');
        }

        const closingName = this.read(tagName);
        if (closingName && closingName !== name) {
            this.fail('UNMATCHED_CLOSING_TAG');
        }

        this.read(spaces);
        if (!closingName || !this.skip('>')) {
            this.fail('INVALID_TAG');
        }

        return {type: 'tag', name, children};
    }

    parseArgument(inTag: boolean): MessageElement {
        this.position++;
        this.read(spaces);
        if (this.skip('}')) {
            this.fail('EMPTY_ARGUMENT');
        }

        const isAtEnd = this.position === this.message.length;
        const name = this.read(identifier);
        if (!name && !isAtEnd) {
            this.fail('MALFORMED_ARGUMENT');
        }

        this.read(spaces);
        if (this.skip('}')) {
            return {type: 'argument', name};
        }

        if (!this.skip(',') && this.position < this.message.length) {
            this.fail('MALFORMED_ARGUMENT');
        }

        this.read(spaces);
        if (this.position === this.message.length) {
            this.fail('EXPECT_ARGUMENT_CLOSING_BRACE');
        }

        const type = this.read(identifier);
        switch (type) {
            case '':
                return this.fail('EXPECT_ARGUMENT_TYPE');
            case 'number':
            case 'date':
            case 'time':
                return {
                    type: type === 'number' ? type : 'date',
                    name,
                    options: this.parseStyle(type),
                };
            case 'plural':
            case 'selectordinal':
            case 'select':
                return this.parseChoices(name, type, inTag);
            default:
                return this.fail('INVALID_ARGUMENT_TYPE');
        }
    }

    closeArgument() {
        if (!this.skip('}')) {
            this.fail('EXPECT_ARGUMENT_CLOSING_BRACE');
        }
    }

    parseStyle(type: 'date' | 'number' | 'time'): FormatOptions | undefined {
        this.read(spaces);

        let style;
        if (this.skip(',')) {
            this.read(spaces);
            style = this.read(argumentStyle).trimEnd();
            if (this.message[this.position] === '\'') {
                this.fail('UNCLOSED_QUOTE_IN_ARGUMENT_STYLE');
            }

            if (!style) {
                this.fail('EXPECT_ARGUMENT_STYLE');
            }
        }

        this.closeArgument();

        if (style?.startsWith('::')) {
            const skeleton = style.slice(2).trimStart();
            if (type === 'number') {
                return parseNumberSkeleton(skeleton);
            }

            return skeleton
                ? parseDateTimeSkeleton(skeleton, this.locale)
                : this.fail('EXPECT_DATE_TIME_SKELETON');
        }

        return style ? styles[type][style] : type === 'time' ? mediumTime : undefined;
    }

    parseInteger(name: string): number {
        const value = this.read(integer);
        if (!value) {
            this.fail('EXPECT_' + name);
        }

        return Number.isSafeInteger(+value) ? +value : this.fail('INVALID_' + name);
    }

    parseChoices(name: string, type: 'plural' | 'select' | 'selectordinal', inTag: boolean): MessageElement {
        const isPlural = type !== 'select';
        const kind = isPlural ? 'PLURAL' : 'SELECT';
        const choices: Record<string, Array<MessageElement>> = {};
        let offset = 0;

        this.read(spaces);
        if (!this.skip(',')) {
            this.fail('EXPECT_SELECT_ARGUMENT_OPTIONS');
        }

        this.read(spaces);
        let selector = this.read(identifier);
        if (isPlural && selector === 'offset') {
            if (!this.skip(':')) {
                this.fail('EXPECT_PLURAL_ARGUMENT_OFFSET_VALUE');
            }

            this.read(spaces);
            offset = this.parseInteger('PLURAL_ARGUMENT_OFFSET_VALUE');
            this.read(spaces);
            selector = this.read(identifier);
        }

        for (;;) {
            if (!selector && isPlural && this.skip('=')) {
                const start = this.position;
                this.parseInteger('PLURAL_ARGUMENT_SELECTOR');
                selector = '=' + this.message.slice(start, this.position);
            }

            if (!selector) {
                break;
            }

            if (Object.hasOwn(choices, selector)) {
                this.fail('DUPLICATE_' + kind + '_ARGUMENT_SELECTOR');
            }

            this.read(spaces);
            if (!this.skip('{')) {
                this.fail('EXPECT_' + kind + '_ARGUMENT_SELECTOR_FRAGMENT');
            }

            choices[selector] = this.parse(true, isPlural, inTag);
            this.closeArgument();
            this.read(spaces);
            selector = this.read(identifier);
        }

        if (!Object.keys(choices).length) {
            this.fail('EXPECT_' + kind + '_ARGUMENT_SELECTOR');
        }

        if (!Object.hasOwn(choices, 'other')) {
            this.fail('MISSING_OTHER_CLAUSE');
        }

        this.closeArgument();

        return {type, name, choices, offset};
    }
}

function joinTexts(parts: Array<any>): Array<any> {
    const joinedParts: Array<any> = [];

    for (const part of parts) {
        const last = joinedParts.length - 1;
        if (typeof part === 'string' && typeof joinedParts[last] === 'string') {
            joinedParts[last] += part;
        } else {
            joinedParts.push(part);
        }
    }

    return joinedParts;
}

export default class MessageFormat {
    message: string;
    locale: string | undefined;
    elements: Array<MessageElement>;

    constructor(message: string, locale?: string) {
        // throws an error if the locale is not valid
        Intl.getCanonicalLocales(locale);

        this.message = message;
        this.locale = locale;
        this.elements = new MessageParser(message, locale).parse();
    }

    /**
     * Returns the text, or an array if one of the values is an object, e.g. a React element.
     */
    format(values?: Record<string, any> | null): any {
        const parts = this.formatElements(this.elements, values);

        return parts.length > 1 ? parts : parts[0] || '';
    }

    formatElements(
        elements: Array<MessageElement>,
        values: Record<string, any> | null | undefined,
        pluralValue?: number
    ): Array<any> {
        const {locale, message} = this;

        return joinTexts(elements.flatMap((element) => {
            if (typeof element === 'string') {
                return element;
            }

            if (element.type === 'pound') {
                return new Intl.NumberFormat(locale).format(pluralValue as number);
            }

            const {name} = element;
            if (!values || !(name in values)) {
                throw new Error(
                    'The intl string context variable "' + name + '" was not provided to the string "' + message + '"'
                );
            }

            const value = values[name];
            switch (element.type) {
                case 'argument':
                    // the additional array keeps flatMap from resolving a value which is an array
                    return [typeof value === 'number' ? String(value) : value || ''];
                case 'date':
                    return new Intl.DateTimeFormat(locale, element.options).format(value);
                case 'number':
                    return new Intl.NumberFormat(locale, element.options)
                        .format(element.options?.scale ? value * element.options.scale : value);
                case 'tag':
                    if (typeof value !== 'function') {
                        throw new Error('Value for "' + name + '" must be of type function');
                    }

                    return value(this.formatElements(element.children, values, pluralValue));
                case 'select':
                    return this.formatElements(element.choices[value] || element.choices.other, values);
                default: {
                    const number = value - element.offset;
                    const type = element.type === 'plural' ? 'cardinal' : 'ordinal';

                    return this.formatElements(
                        element.choices['=' + value]
                            || element.choices[new Intl.PluralRules(locale, {type}).select(number)]
                            || element.choices.other,
                        values,
                        number
                    );
                }
            }
        }));
    }
}
