import originalSanitizeHtml from 'sanitize-html';
import {sanitizeHtml} from '../index';

// compares the results with the package sanitize-html, which has been used before

const allowedTags = ['b', 'em', 'i', 's', 'small', 'strong', 'sub', 'sup', 'time', 'u'];

const sanitize = (html: string) => sanitizeHtml(html, allowedTags);
const originalSanitize = (html: string) => originalSanitizeHtml(html, {
    allowedAttributes: {},
    allowedTags,
    disallowedTagsMode: 'recursiveEscape',
});

function expectHarmlessHtml(html: string) {
    const container = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html');

    container.querySelectorAll('body > div *').forEach((element) => {
        expect(allowedTags).toContain(element.tagName.toLowerCase());
        expect(element.attributes).toHaveLength(0);
    });
    expect(container.querySelectorAll('body > *')).toHaveLength(1);
}

test.each([
    'test string',
    'I am a <b>bold</b> and <i>italic</i>',
    'Unwanted and dangerous <table>tags</table> are <u>sanitized</u> <script>console.log("muhahaha")</script>',
    '<p>First</p><p>Second <strong>strong</strong></p>',
    '<p>First<p>Second<ul><li>1<li>2</ul>',
    '<h1>Title<h2>Other</h2>',
    '<b class="test" onclick="alert(1)">Bold</b>',
    '<B>Upper</B> <Strong>case</sTRONG>',
    '<a href="https://sulu.io?a=1&amp;b=2" title="a > b">Link</a>',
    '<time datetime="2020-01-01">today</time>',
    // eslint-disable-next-line max-len
    'a &amp; b &lt;c&gt; &quot;d&quot; &nbsp; &auml; &#228; &#xe4; &euro &copy2020 &unknown; & &; &# &#x; &#0; &#128; AT&T',
    '1 < 2 > 3 << 4 <5 <',
    'Line<br>break<br/>and<br />more</br>',
    '<img src=x onerror=alert(1)><image src=x><hr><input value="a"><embed><wbr>',
    '<b>not closed <i>twice',
    '</b>not opened</i></p></div>',
    '<b><i>wrong</b> order</i>',
    '<!-- comment --><b>a</b><!-- not closed <b>b</b>',
    '<!--><b>a</b><!---><i>b</i>--><!-- a --!>c<!-- a -- b --->d',
    '<!DOCTYPE html><html><head><title>A &amp; B</title></head><body>text</body></html>',
    '<?php echo "a"; ?>text<![CDATA[<b>data</b>]]>',
    '<div><b>nested</b></div><b>after</b>',
    '<table><tr><td>1<td>2<tr><td>3</table>',
    '<select><option>1<option>2</select><textarea><b>&lt;text&gt;</b></textarea>',
    '<dl><dt>a<dd>b<dt>c</dl><ruby>a<rt>b<rp>c</ruby>',
    '<form>a<form>b</form>c</form>',
    '<sub>1</sub><sup>2</sup><small>3</small><s>4</s><em>5</em><u>6</u>',
    '<b/>bold <i/ >italic',
    '\n  <b>\n text </b>\t\r\n ',
    'öäü € 😀 <b>ß</b>',
])('Return the same as the package for "%s"', (html) => {
    expect(sanitize(html)).toEqual(originalSanitize(html));
    expectHarmlessHtml(sanitize(html));
});

test.each([
    '<script>alert(1)</script>',
    '<SCRIPT SRC=//evil.example/x.js></SCRIPT>',
    '<scr<script>ipt>alert(1)</scr</script>ipt>',
    '<script/src=data:,alert(1)>',
    '<script>a</script foo="bar">b',
    '<script>a</scripty></script >b',
    '<<script>alert(1);//<</script>',
    '<img src="x" onerror="alert(1)">',
    '<img """><script>alert(1)</script>">',
    '<img/src=x/onerror=alert(1)>',
    '<svg onload=alert(1)>',
    '<b onmouseover=alert(1)>b</b>',
    '<b/onmouseover=alert(1)>b</b>',
    '<b\nonmouseover\n=\nalert(1)>b</b>',
    '<b title="</b><script>alert(1)</script>">b</b>',
    '<b title=\'"><img src=x onerror=alert(1)>\'>b</b>',
    '<i style="background:url(javascript:alert(1))">i</i>',
    '<a href="javascript:alert(1)">a</a>',
    '<a href=" &#14; javascript:alert(1)">a</a>',
    '<iframe src="javascript:alert(1)"><b>a</b></iframe>',
    '<iframe><script>alert(1)</script>',
    '<iframe srcdoc="&lt;script&gt;alert(1)&lt;/script&gt;"></iframe>',
    '<style>@import "javascript:alert(1)";</style>',
    '<style><img src="</style><img src=x onerror=alert(1)//">',
    '<title><img src="</title><img src=x onerror=alert(1)>">',
    '<textarea><script>alert(1)</script></textarea><script>alert(2)</script>',
    '<xmp><img src=x onerror=alert(1)></xmp>',
    '<noembed><img src=x></noembed><noframes><img src=x></noframes>',
    '<plaintext><img src=x onerror=alert(1)></plaintext>',
    '<!--<img src="--><img src=x onerror=alert(1)//">',
    '<!-- --!><img src=x onerror=alert(1)>-->',
    '<![CDATA[<img src=x onerror=alert(1)>]]>',
    '<!foo><img src=x>',
    '</ script><img src=x>',
    '<math><mi//xlink:href="data:x,<script>alert(1)</script>">',
    '&lt;script&gt;alert(1)&lt;/script&gt;',
    '&lt;img src=x onerror=alert(1)&gt;',
    '&amp;lt;script&amp;gt;',
    '<b>&lt;/b&gt;&lt;script&gt;</b>',
    '<object data="javascript:alert(1)"><embed src="javascript:alert(1)"></object>',
    '<body onload=alert(1)><base href="javascript:alert(1)//">',
    '<meta http-equiv="refresh" content="0;url=javascript:alert(1)">',
    '<link rel=stylesheet href=x><form action="javascript:alert(1)"><button>a</button></form>',
    '<x onclick=alert(1)>x</x><custom-element></custom-element>',
    '<b\0onclick=alert(1)>x</b>',
])('Return the same as the package for the attack "%s"', (html) => {
    expect(sanitize(html)).toEqual(originalSanitize(html));
    expectHarmlessHtml(sanitize(html));
});

test.each([
    // the package loses the start of the tag here
    ['<img src=`x` onerror=alert(1)//', '&lt;img src=`x` onerror=alert(1)//'],
    ['<svg/onload=alert(1)//', '&lt;svg/onload=alert(1)//'],
    ['1 <b and 2', '1 &lt;b and 2'],
    // the package adds the last character of the end tag as text here
    ['<b>a</b >', '<b>a</b>'],
    // the package decodes these characters, because scripts of a SVG are parsed in another way
    [
        '<svg><script>alert&#40;1&#41;</script></svg>',
        '&lt;svg&gt;&lt;script&gt;alert&amp;#40;1&amp;#41;&lt;/script&gt;&lt;/svg&gt;',
    ],
])('Return harmless HTML for "%s", but not the same as the package', (html, expectedHtml) => {
    expect(sanitize(html)).toEqual(expectedHtml);
    expect(originalSanitize(html)).not.toEqual(expectedHtml);
    expectHarmlessHtml(sanitize(html));
});

test('Return the same as the package for random markup', () => {
    // small generator with a fixed seed, so that a failure can be reproduced
    let seed = 42;
    const random = (max: number) => {
        seed = (seed * 1103515245 + 12345) % 2147483648;

        return Math.floor(seed / 2147483648 * max);
    };
    const parts = [
        '<b>', '</b>', '<i>', '</i>', '<p>', '</p>', '<div class="a">', '</div>', '<li>', '</li>', '<ul>', '</ul>',
        '<br>', '<script>',
        '</script>', '<textarea>', '</textarea>', '<style>', '</style>', '<td>', '<tr>', '<table>', '</table>',
        '<img src=x>', 'text',
        ' ', '&lt;', '&amp;', '&', '>', '< ', '<u title=">">', '</u>', '<!--', '-->', '<!a>', '<a href=\'"\'>', '</a>',
        '"', '\'', '=', '/',
        '<h1>', '</h2>', '<option>', '<select>', '<strong/>', '</strong >', '<title>', '</title>',
    ];

    for (let i = 0; i < 3000; i++) {
        const html = Array.from({length: 1 + random(10)}, () => parts[random(parts.length)]).join('') + '.';
        expect([html, sanitize(html)]).toEqual([html, originalSanitize(html)]);
        expectHarmlessHtml(sanitize(html));
    }
});
