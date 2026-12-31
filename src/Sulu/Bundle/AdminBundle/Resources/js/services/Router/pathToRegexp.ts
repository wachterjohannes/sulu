/**
 * The paths of the routes with the syntax of the package path-to-regexp 6:
 * "/webspaces/:webspace/pages/:locale/:id?", "/:type(a|b)", "{/:optional}?", "/:path+"
 */
type PathAttribute = {
    modifier: string,
    name: string | number,
    pattern: string,
    prefix: string,
    suffix: string,
};

type Token = {index: number, type: 'char' | 'close' | 'escaped' | 'modifier' | 'name' | 'open' | 'pattern',
value: string,};

const DELIMITERS = '\\/#\\?';

function escapeRegExp(text: string) {
    return text.replace(/[.+*?=^!:${}()[\]|/\\]/g, '\\$&');
}

function fail(path: string, index: number): never {
    throw new TypeError('The path "' + path + '" is not valid at ' + index);
}

function readPattern(path: string, start: number) {
    let depth = 1;
    let end = start;

    if (path[start] === '?') {
        fail(path, start);
    }

    for (; depth; end++) {
        const char = path[end];

        if (!char) {
            fail(path, start);
        } else if (char === '\\') {
            end++;
        } else if (char === ')') {
            depth--;
        } else if (char === '(') {
            depth++;
            if (path[end + 1] !== '?') {
                fail(path, end); // the groups of the pattern would be mistaken for attributes
            }
        }
    }

    return path.slice(start, end - 1) || fail(path, start);
}

function tokenize(path: string): Array<Token> {
    const tokens: Array<Token> = [];

    for (let index = 0; index < path.length;) {
        const char = path[index];
        let type: Token['type'] = 'char';
        let value = char;
        let {length} = value;

        if (/[*+?]/.test(char)) {
            type = 'modifier';
        } else if (char === '\\') {
            type = 'escaped';
            value = path.charAt(index + 1);
            length = 2;
        } else if (char === '{') {
            type = 'open';
        } else if (char === '}') {
            type = 'close';
        } else if (char === ':') {
            type = 'name';
            value = /^\w*/.exec(path.slice(index + 1))?.[0] || fail(path, index);
            length = value.length + 1;
        } else if (char === '(') {
            type = 'pattern';
            value = readPattern(path, index + 1);
            length = value.length + 2;
        }

        tokens.push({type, value, index});
        index += length;
    }

    return tokens;
}

function parse(path: string): Array<PathAttribute | string> {
    const tokens = tokenize(path);
    const parts: Array<PathAttribute | string> = [];
    let position = 0;
    let unnamedAttributes = 0;
    let text = '';

    const consume = (type: Token['type']) => tokens[position]?.type === type ? tokens[position++].value : '';

    const consumeText = () => {
        let consumedText = '';
        for (let value; (value = consume('char') || consume('escaped'));) {
            consumedText += value;
        }

        return consumedText;
    };

    const addText = () => {
        if (text) {
            parts.push(text);
            text = '';
        }
    };

    // an attribute without a pattern ends in front of the next delimiter, or of the text in front of itself
    const createPattern = (prefix: string) => {
        const previousPart = parts[parts.length - 1];
        const previousText = prefix || (typeof previousPart === 'string' ? previousPart : '');

        if (previousPart && !previousText) {
            fail(path, tokens[position - 1].index);
        }

        return !previousText || /[/#?]/.test(previousText)
            ? '[^' + DELIMITERS + ']+?'
            : '(?:(?!' + escapeRegExp(previousText) + ')[^' + DELIMITERS + '])+?';
    };

    while (position < tokens.length) {
        const start = position;
        const char = consume('char');
        const name = consume('name');
        const pattern = consume('pattern');

        if (name || pattern) {
            const prefix = /[./]/.test(char) ? char : '';
            if (!prefix) {
                text += char;
            }
            addText();

            parts.push({
                name: name || unnamedAttributes++,
                prefix,
                suffix: '',
                pattern: pattern || createPattern(prefix),
                modifier: consume('modifier'),
            });
            continue;
        }

        text += char || consume('escaped');
        if (position > start) {
            continue;
        }

        addText();
        if (!consume('open')) {
            fail(path, tokens[position].index);
        }

        const prefix = consumeText();
        const groupName = consume('name');
        const groupPattern = consume('pattern');
        const suffix = consumeText();
        if (!consume('close')) {
            fail(path, tokens[position]?.index ?? path.length);
        }

        parts.push({
            name: groupName || (groupPattern ? unnamedAttributes++ : ''),
            prefix,
            suffix,
            pattern: groupName && !groupPattern ? createPattern(prefix) : groupPattern,
            modifier: consume('modifier'),
        });
    }

    addText();

    return parts;
}

/**
 * Returns the names of the attributes in the order of the groups of the regular expression.
 */
export function getAttributeNames(path: string): Array<string> {
    return parse(path).flatMap((part) => typeof part !== 'string' && part.pattern ? String(part.name) : []);
}

export function pathToRegexp(path: string): RegExp {
    const parts = parse(path).map((part) => {
        if (typeof part === 'string') {
            return escapeRegExp(part);
        }

        const {modifier, name, pattern} = part;
        const prefix = escapeRegExp(part.prefix);
        const suffix = escapeRegExp(part.suffix);
        const isRepeated = modifier === '+' || modifier === '*';

        if (!pattern) {
            return '(?:' + prefix + suffix + ')' + modifier;
        }

        if (!prefix && !suffix) {
            if (isRepeated) {
                throw new TypeError('Can not repeat "' + name + '" without a prefix and suffix');
            }

            return '(' + pattern + ')' + modifier;
        }

        return isRepeated
            ? '(?:' + prefix + '((?:' + pattern + ')(?:' + suffix + prefix + '(?:' + pattern + '))*)' + suffix + ')'
                + (modifier === '*' ? '?' : '')
            : '(?:' + prefix + '(' + pattern + ')' + suffix + ')' + modifier;
    });

    return new RegExp('^' + parts.join('') + '[' + DELIMITERS + ']?$', 'i');
}

/**
 * Inserts the attributes into the path.
 */
export function compilePath(path: string, attributes: Record<string, any>): string {
    return parse(path).map((part) => {
        if (typeof part === 'string') {
            return part;
        }

        const {modifier, name, pattern, prefix, suffix} = part;
        const value = attributes[name];
        const isOptional = modifier === '?' || modifier === '*';
        const isRepeated = modifier === '+' || modifier === '*';
        const isList = Array.isArray(value);

        if (isList ? !isRepeated : typeof value !== 'string' && typeof value !== 'number') {
            if (isOptional && !isList) {
                return '';
            }

            throw new TypeError(
                'Expected "' + name + '" to ' + (isList
                    ? 'not repeat, but got an array'
                    : 'be ' + (isRepeated ? 'an array' : 'a string'))
            );
        }

        if (isList && !value.length && !isOptional) {
            throw new TypeError('Expected "' + name + '" to not be empty');
        }

        return (isList ? value : [String(value)]).map((segment) => {
            if (!new RegExp('^(?:' + pattern + ')$', 'i').test(segment)) {
                throw new TypeError(
                    'Expected ' + (isList ? 'all ' : '') + '"' + name + '" to match "' + pattern + '", but got "'
                    + segment + '"'
                );
            }

            return prefix + segment + suffix;
        }).join('');
    }).join('');
}
