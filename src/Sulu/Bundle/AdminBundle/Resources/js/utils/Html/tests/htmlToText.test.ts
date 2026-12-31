import textVersion from 'textversionjs';
import htmlToText from '../htmlToText';

function expectSame(html: any) {
    expect([html, htmlToText(html)]).toEqual([html, textVersion(html)]);
}

function expectSamePlainText(html: any) {
    expect([html, htmlToText(html, {isPlain: true})])
        .toEqual([html, textVersion(html, {headingStyle: 'linebreak', listStyle: 'linebreak'} as any)]);
}

test.each([
    '', 'text', ' text ', undefined, null, 5,
    '<p>First</p><p>Second<br>line<br />third</p>',
    '<h1>One</h1><h2 class="a">Two <b>bold</b></h2><h3>Three</h3><h6>Six</h6><H1>Upper</H1><h1>a</h2>',
    '<ul><li>a</li><li class="x">b<br />c</li></ul>', '<ol><li>a</li><li>b<br />c</li><li></li></ol>',
    '<ol start="9"><li>a</li><li>b</li><li><p>c</p></li></ol>', '<ol start="99"><li>a</li><li>b</li></ol>',
    '<ol start="1000"><li>a</li></ol>', '<ol start="0"><li>a</li></ol>', '<OL><LI>a</LI></OL>',
    '<ul><li>a<ol><li>b</li><li>c<ul><li>d</li></ul></li></ol></li><li>e</li></ul>',
    '<img src="a.png" alt="A"><img alt=""><img src="b.png"/>',
    '<a href="/x" class="b">Link</a> <a class="b" href="">Empty</a> <a>none</a> <a href="/y"><b>bold</b></a>',
    '<a href="/a">$1 $&</a>', '<table><tr><td>a</td><td class="x">b</td></tr></table>',
    '<div>a</div><div id="x">b</div>',
    'a<script>alert("<p>x</p>")</script>b<style type="text/css">p {}</style>c',
    '<html><head><title>T</title></head><body class="x">Body</body>after</html>', 'before<body>a</body><body>b</body>',
    'a&nbsp;&nbsp;b &amp; c\t\td', '&nbsp;a', 'a\n\n<p> </p>\r\nb', '<span>a</span><sulu-link href="1">x</sulu-link>',
    'a < b > c', '1 <2', '<pre>x</pre><link><article>y</article><header>', '<!-- comment --><p>a</p>', '<b/>a<br/>b',
])('Convert %p like textversionjs', (html) => {
    expectSame(html);
    expectSamePlainText(html);
});

test('Convert random HTML like textversionjs', () => {
    let seed = 1;
    const random = (limit: number) => {
        seed = seed * 48271 % 2147483647;
        return seed % limit;
    };
    const tags = ['p', 'div', 'h1', 'h2', 'h4', 'ul', 'ol', 'li', 'li', 'a href="/x"', 'td', 'b', 'span class="a b"',
        'body'];
    const texts = ['a', 'b c', ' ', '&nbsp;', '<br />', '<br>', '\n', '<img src="s" alt="d">', '<', '>', '</p>',
        '<li>', '\t'];

    const create = (depth: number): string => {
        let html = '';
        for (let length = random(4); length >= 0; length--) {
            if (depth && random(2)) {
                const tag = tags[random(tags.length)];
                html += '<' + tag + '>' + create(depth - 1) + '</' + tag.split(' ')[0] + '>';
            } else {
                html += texts[random(texts.length)];
            }
        }

        return html;
    };

    let compared = 0;
    for (let run = 0; run < 20000; run++) {
        const html = create(4);
        expectSamePlainText(html);

        // the package never returns if a list is not closed correctly
        if (!/<[ou]l/i.test(htmlToText(html))) {
            compared++;
            expectSame(html);
        }
    }

    expect(compared).toBeGreaterThan(15000);
});

test('Convert lists which are not closed correctly', () => {
    expect(htmlToText('<ol><ul><li>a</li></ol>')).toBe('<ol><ul><li>a</li></ol>\n');
});
