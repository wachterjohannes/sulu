const EMPTY_LINE = '\n&nbsp;\n';

function replaceListItems(match: string, type: string, attributes: string, items: string) {
    let index = Number(/start="([0-9]+)"/i.exec(attributes)?.[1] || 1) - 1;

    return '<p>' + items.replace(/<li[^>]*>((?:(?!<li[^>]*>|<\/li>).)*)<\/li>/gi, (match, item) => {
        let isNumbered = type === 'o';

        // every line of the item is indented, the first one of an ordered list gets the number
        return item.replace(/(?:^|<br \/>)(?!<p>)/gi, () => {
            const bullet = isNumbered ? String(++index).padEnd(3, '-') : '---';
            isNumbered = false;

            return '<br />' + bullet;
        });
    }) + '</p>';
}

function formatLists(html: string): string {
    let text = html;

    // starts with the innermost lists
    for (let previousText; previousText !== text;) {
        previousText = text;
        text = text.replace(/<(o|u)l([^>]*)>((?:(?!<[ou]l[^>]*>|<\/[ou]l>).)*)<\/\1l>/gi, replaceListItems);
    }

    return text;
}

function formatHeadings(html: string): string {
    return [['1', '='], ['2', '-'], ['[3-6]', '']].reduce((text, [level, underline]) => text.replace(
        new RegExp('<h(' + level + ')[^>]*>((?:(?!<\\/h\\1>).)*)<\\/h\\1>', 'gi'),
        (match, matchedLevel, heading) => EMPTY_LINE + heading
            + (underline && '\n' + underline.repeat(heading.length)) + EMPTY_LINE
    ), html);
}

const removeListsAndHeadings = (html: string) => html
    .replace(/<\/?(?:ul|ol|li)[^>]*>/gi, '\n')
    .replace(/<h([1-6])[^>]*>([^<]*)<\/h\1>/gi, '\n$2\n');

/**
 * Converts HTML to a readable text, which has the format of the package textversionjs: every block is in an own line,
 * headings are underlined, list items are indented and the addresses of links and images are added in parentheses.
 * Plain texts only have line breaks around headings and list items.
 */
export default function htmlToText(html: string, {isPlain = false}: {isPlain?: boolean} = {}): string {
    let text = String(html)
        .replace(/[\n\r]/g, ' ')
        .replace(/<\/body>.*/i, '')
        .replace(/^.*?<body[^>]*>/i, '')
        .replace(/<(script|style)(?: [^>]*)?>(?:(?!<\/\1(?: [^>]*)?>).)*<\/\1>/gi, '')
        // removes all tags which are not handled below
        .replace(/<\/?(?!(?:h[1-6]|img|a|ul|ol|li|p|div|td|br)(?: [^>]*)?>)[^>/][^<>]*>/gi, '')
        .replace(/<img([^>]*)>/gi, (match, attributes) => {
            const source = /src="([^"]*)"/i.exec(attributes)?.[1] || '';
            const description = /alt="([^"]*)"/i.exec(attributes)?.[1] || 'image';

            return '![' + description + '] (' + source + ')';
        });

    text = (isPlain ? removeListsAndHeadings(text) : formatHeadings(formatLists(text)))
        .replace(/<(?:br|\/?(?:p|div|td))(?: [^>]*)?>/gi, '\n')
        .replace(/<a[^>]*href="([^"]*)"[^>]*>([^<]+)<\/a[^>]*>/gi, ' [$2] ($1) ')
        .replace(/\n[ \t\f]*/g, '\n')
        .replace(/\n+/g, '\n')
        .replace(/(?: |&nbsp;|\t)+/gi, ' ')
        .replace(/\n +/g, '\n')
        .replace(/^ +/, '')
        .replace(/^\n+/, '');

    return text.endsWith('\n') ? text : text + '\n';
}
