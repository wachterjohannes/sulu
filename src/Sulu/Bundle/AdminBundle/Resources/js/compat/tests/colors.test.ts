/* eslint-disable max-len */
import originalConvert from 'color-convert';
import names from 'color-name';
import originalParse from 'color-parse';
import convert from '../color-convert';
import parse from '../color-parse';

// compares the results with the packages color-convert and color-parse, which CKEditor would import without the alias

const colors: {[space: string]: Array<Array<number>>} = {cmyk: [], gray: [], hsl: [], hsv: [], hwb: [], lab: [], lch: [], oklab: [], oklch: [], rgb: [], xyz: []};

for (let a = 0; a <= 10; a++) {
    colors.gray.push([a * 10]);
    for (let b = 0; b <= 10; b++) {
        for (let c = 0; c <= 10; c++) {
            colors.rgb.push([a * 25.5, b * 25.5, c * 25.5].map(Math.round));
            colors.cmyk.push([a * 10, b * 10, c * 10, (a + b + c) * 3]);
            ['hsl', 'hsv', 'hwb'].forEach((space) => colors[space].push([a * 35.9, b * 10, c * 10]));
            colors.lab.push([a * 10, b * 25 - 125, c * 25 - 125]);
            colors.lch.push([a * 10, b * 13, c * 35.9]);
            colors.oklab.push([a * 10, b * 8 - 40, c * 8 - 40]);
            colors.oklch.push([a * 10, b * 4, c * 35.9]);
            colors.xyz.push([a * 9.5, b * 10, c * 10.8]);
        }
    }
}

const convertAll = (functions: any, from: string, to: string) => colors[from]
    .map((color) => [color, functions[from][to](color)])
    // -0 is no difference
    .map(([color, result]) => [color, Array.isArray(result) ? result.map((value) => value + 0) : result]);

// HSV to HSL is missing, because HSV is no color model of CSS and the package uses another way with other rounding there
describe.each(Object.keys(colors))('Convert "%s"', (from) => {
    test.each(['hex', 'rgb', 'hsl', 'hwb', 'lab', 'lch'].filter((to) => from !== to && from + to !== 'hsvhsl' && (from !== 'gray' || /^(hex|rgb|hsl)$/.test(to))))(
        'to "%s" like the package',
        (to) => {
            const results = convertAll(convert, from, to);
            const expectedResults = convertAll(originalConvert, from, to);

            if (!expectedResults.some(([, result]) => Array.isArray(result))) {
                expect(results).toEqual(expectedResults);

                return;
            }

            // the hue of a gray color has no meaning, it depends on the last digits of the numbers
            const isGray = (color: Array<number>) => to === 'hsl' ? color[1] === 0 : to === 'hwb' && color[1] + color[2] >= 99;

            results.forEach(([, result], index) => {
                const expectedResult = expectedResults[index][1];

                result.forEach((value: number, channel: number) => {
                    if (channel > 0 || !isGray(expectedResult)) {
                        expect(Math.abs(value - expectedResult[channel])).toEqual(0);
                    }
                });
            });
        }
    );
});

test.each(['#fff', '#abc', '#ABCDEF', '#12345678', '#0', '#'])('Convert "%s" like the package', (hex) => {
    ['rgb', 'hsl', 'hwb', 'lab', 'lch'].forEach((to) => {
        const withoutNegativeZero = (values: Array<number>) => values.map((value) => value + 0);
        expect(withoutNegativeZero(convert.hex[to](hex)))
            .toEqual(withoutNegativeZero((originalConvert as any).hex[to](hex)));
    });
});

test.each([
    '#fff', '#FFFF', '#abcd', '#abcdef', '#abcdef80', '#0', '#',
    'rgb(1, 2, 3)', 'rgb(1 2 3)', 'rgba(1, 2, 3, 0.5)', 'rgb(1 2 3 / 50%)', 'rgb(10%, 20%, 30%)', 'RGB(1,2,3)', 'rgb(1 none 3)',
    'hsl(120, 50%, 25%)', 'hsla(120deg, 50%, 25%, .3)', 'hsl(0.5turn 50% 25%)', 'hsl(100grad 50% 25%)', 'hsl(2rad 50% 25%)',
    'hwb(120 10% 20%)', 'hwb(120 10% 20% / 0.5)', 'lab(50% 40 -20)', 'lab(50 50% -20%)', 'lch(50% 50 120)', 'lch(50 50% 120deg)',
    'oklab(50% 0.1 -50%)', 'oklch(0.5 50% 120)', 'cmyk(10%, 20%, 30%, 40%)', 'color(srgb 0.1 20% 0.3)', 'gray(50)', '', 'foo', '12px',
])('Parse "%s" like the package', (color) => {
    const {alpha, space, values} = originalParse(color);
    const result = parse(color);

    expect(result.space).toEqual(space);
    expect(result.alpha).toBeCloseTo(alpha, 10);
    expect(result.values).toHaveLength(values.length);
    values.forEach((value: number, index: number) => expect(result.values[index]).toBeCloseTo(value, 10));
});

test('Parse the name of a color with the browser', () => {
    // jsdom has no canvas
    let fillStyle = '';
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        get fillStyle() {
            return fillStyle;
        },
        set fillStyle(value: string) {
            const channels = (names as any)[value];
            fillStyle = value[0] === '#'
                ? value
                : channels ? '#' + (originalConvert as any).rgb.hex(channels).toLowerCase() : fillStyle;
        },
    } as any);

    [...Object.keys(names), 'transparent', 'unknown'].forEach((name) => {
        expect([name, parse(name)]).toEqual([name, {...originalParse(name), space: originalParse(name).space || undefined}]);
    });
});
