import {getColorState, hslToRgb, hsvToRgb, isValidHex, parseColor} from '../color';

test.each([
    ['#abc', {a: 1, b: 204, g: 187, r: 170}],
    ['AABBCC', {a: 1, b: 204, g: 187, r: 170}],
    ['#ff000033', {a: 0.2, b: 0, g: 0, r: 255}],
])('Parse "%s"', (value, expectedColor) => {
    expect(parseColor(value)).toEqual(expectedColor);
});

test.each([
    ['#abc', true],
    ['abcdef', true],
    ['#abcd', false],
    ['abcd', false],
    ['#abcdef12', false],
])('Check the hexadecimal value "%s"', (value, expectedResult) => {
    expect(isValidHex(value)).toBe(expectedResult);
});

test('Convert colors', () => {
    expect(getColorState(hsvToRgb({a: 1, h: 190, s: 1, v: 1}), 0).hex).toBe('#00d4ff');
    expect(getColorState(hslToRgb({a: 1, h: 210, l: 0.8, s: 0.25}), 0).hex).toBe('#bfccd9');
    expect(getColorState({a: 1, b: 204, g: 187, r: 170}, 0)).toEqual(expect.objectContaining({
        hex: '#aabbcc',
        hsl: {a: 1, h: 210, l: expect.closeTo(0.7333), s: expect.closeTo(0.25)},
        hsv: {a: 1, h: 210, s: expect.closeTo(0.1667), v: 0.8},
        rgb: {a: 1, b: 204, g: 187, r: 170},
    }));
});

test('Keep the hue for gray', () => {
    const {hsl, oldHue} = getColorState(parseColor('#808080'), 120);

    expect(hsl.h).toBe(120);
    expect(oldHue).toBe(120);
});
