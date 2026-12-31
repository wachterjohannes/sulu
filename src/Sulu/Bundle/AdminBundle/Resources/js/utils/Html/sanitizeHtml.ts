// start tags closing an open element implicitly, e.g. a "li" in front of the next "li"
const closedElements: {[tag: string]: string} = {};

const addClosedElements = (tags: string, elements: string) => {
    tags.split(' ').forEach((tag) => {
        closedElements[tag] = elements;
    });
};

addClosedElements(
    'p address article aside blockquote details div dl fieldset figcaption figure footer form header hr main nav ol '
    + 'pre section table ul',
    'p'
);
addClosedElements('h1 h2 h3 h4 h5 h6', 'h1 h2 h3 h4 h5 h6 p');
addClosedElements('select input output button datalist textarea',
    'input option optgroup select button datalist textarea');
addClosedElements('optgroup', 'optgroup option');
addClosedElements('tr', 'tr th td');
addClosedElements('td', 'thead th td');
addClosedElements('tbody tfoot', 'thead tbody');
addClosedElements('body', 'head link script');
addClosedElements('dd dt', 'dd dt');
addClosedElements('rt rp', 'rt rp');
['a', 'li', 'option', 'th'].forEach((tag) => addClosedElements(tag, tag));

const voidElements = 'area base basefont br col hr img input link meta '
    + 'command embed frame isindex keygen param source track wbr';
const selfClosedElements = voidElements.slice(0, voidElements.indexOf('command'));
const textElements = 'script style xmp iframe noembed noframes title textarea';

const isIn = (elements: string | undefined, tag: string) => !!elements && elements.split(' ').includes(tag);

const attributeRegExp = /[\s/]*(?:([^\s/>][^\s/>=]*)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>][^\s>]*|(?=>)))?)?/y;

const entityRegExp = /&(?:#x[\da-f]+|#\d+|[a-z][a-z\d]*);?/gi;

function decodeEntities(text: string): string {
    const element = document.implementation.createHTMLDocument('').createElement('div');

    return text.replace(entityRegExp, (entity) => {
        element.innerHTML = entity;

        return element.textContent || '';
    });
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Returns HTML that contains only the allowed tags without any attributes. All other tags are escaped including the
 * tags inside of them, so that they are visible as text. Comments are removed.
 */
export default function sanitizeHtml(html: string, allowedTags: Array<string>): string {
    const elements: Array<string> = [];
    let disallowedElements = 0;
    let result = '';
    let position = 0;

    const addText = (text: string) => {
        result += escapeHtml(decodeEntities(text));
    };

    const addTag = (tag: string, allowed: boolean) => {
        result += allowed ? tag : escapeHtml(tag);
    };

    const closeElement = (implied: boolean) => {
        const tag = elements.pop() || '';
        const allowed = allowedTags.includes(tag);
        const escaped = disallowedElements > 0;

        if (!allowed) {
            disallowedElements--;
        }

        if (allowed || !implied) {
            addTag('</' + tag + '>', !escaped);
        }
    };

    const openElement = (tag: string) => {
        while (elements.length && isIn(closedElements[tag], elements[elements.length - 1])) {
            closeElement(true);
        }

        const allowed = allowedTags.includes(tag);

        if (isIn(voidElements, tag)) {
            addTag('<' + tag + (isIn(selfClosedElements, tag) ? ' />' : '>'), false);

            return;
        }

        if (!allowed) {
            disallowedElements++;
        }

        elements.push(tag);
        addTag('<' + tag + '>', !disallowedElements);
    };

    while (position < html.length) {
        const start = html.indexOf('<', position);

        if (start < 0) {
            addText(html.slice(position));
            position = html.length;
            break;
        }

        const rest = html.slice(start, start + 4);

        if (!/^<[a-z/!?]/i.test(rest)) {
            addText(html.slice(position, start + 1));
            position = start + 1;
            continue;
        }

        addText(html.slice(position, start));
        position = start;

        if (rest === '<!--') {
            const end = html.slice(start + 4).match(/^-?>|--!?>/);
            position = end ? start + 4 + end.index! + end[0].length : html.length;
            continue;
        }

        const name = html.slice(start).match(/^<\/?([a-z][^\s/>]*)/i);
        const tag = name ? name[1].toLowerCase().replace(/^image$/, 'img') : '';

        if (!name || rest[1] === '/') {
            const end = html.indexOf('>', start);

            if (end < 0) {
                position = name ? start : html.length;
                break;
            }

            position = end + 1;

            if (elements.includes(tag)) {
                while (elements[elements.length - 1] !== tag) {
                    closeElement(true);
                }
                closeElement(false);
            } else if (tag === 'p') {
                openElement(tag);
                closeElement(false);
            } else if (tag === 'br') {
                openElement(tag);
            }

            continue;
        }

        attributeRegExp.lastIndex = start + name[0].length;

        while (html[attributeRegExp.lastIndex] !== '>') {
            const index = attributeRegExp.lastIndex;
            const match = attributeRegExp.exec(html);

            if (!match || attributeRegExp.lastIndex === index) {
                break;
            }
        }

        const end = attributeRegExp.lastIndex;

        if (html[end] !== '>') {
            // the tag is not complete
            break;
        }

        position = end + 1;

        if (tag !== 'form' || !elements.includes(tag)) {
            openElement(tag);
        }

        if (tag === 'plaintext') {
            result += escapeHtml(html.slice(position));
            position = html.length;
        } else if (isIn(textElements, tag)) {
            const closingTag = html.slice(position).match(new RegExp('</' + tag + '(?=[\\s/>])', 'i'));
            const textEnd = closingTag ? position + closingTag.index! : html.length;
            const text = html.slice(position, textEnd);

            if (tag === 'title' || tag === 'textarea') {
                addText(text);
            } else {
                result += escapeHtml(text);
            }
            position = textEnd;
        }
    }

    while (elements.length) {
        closeElement(true);
    }

    return result + escapeHtml(html.slice(position));
}
