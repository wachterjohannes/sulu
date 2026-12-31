/**
 * Converts colors between the color models of CSS like the package color-convert 3, which CKEditor needs for its color
 * picker. Models which do not exist in CSS are missing.
 */
type Color = Array<number>;
type Conversion = (color: Color) => Color;

const toHue = (r: number, g: number, b: number) => {
    const max = Math.max(r, g, b);
    const delta = max - Math.min(r, g, b);

    if (!delta) {
        return 0;
    }

    const hue = r === max ? (g - b) / delta : g === max ? 2 + (b - r) / delta : 4 + (r - g) / delta;

    return hue < 0 ? hue * 60 + 360 : hue * 60;
};

const toLinear = (value: number) => value / 255 > 0.04045
    ? ((value / 255 + 0.055) / 1.055) ** 2.4
    : value / 255 / 12.92;

const fromLinear = (value: number) => 255 * Math.min(Math.max(
    0,
    value > 0.0031308 ? 1.055 * value ** (1 / 2.4) - 0.055 : value * 12.92
), 1);

const white = [95.047, 100, 108.883];
const labLimit = (6 / 29) ** 3;

const xyzToLab = (xyz: Color): Color => {
    const [x, y, z] = xyz
        .map((value, index) => value / white[index])
        .map((value) => value > labLimit ? value ** (1 / 3) : 7.787 * value + 16 / 116);

    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};

const labToXyz = ([l, a, b]: Color): Color => {
    const y = (l + 16) / 116;

    return [a / 500 + y, y, y - b / 200]
        .map((value) => value ** 3 > labLimit ? value ** 3 : (value - 16 / 116) / 7.787)
        .map((value, index) => value * white[index]);
};

const hwbToRgb = ([hue, whiteness, blackness]: Color): Color => {
    const sum = Math.max(1, (whiteness + blackness) / 100);
    const min = whiteness / 100 / sum;
    const max = 1 - blackness / 100 / sum;
    const position = hue / 360 * 6;
    const sector = Math.floor(position);
    const fraction = position - sector;
    const middle = min + (sector % 2 ? 1 - fraction : fraction) * (max - min);

    return [
        [max, middle, min],
        [middle, max, min],
        [min, max, middle],
        [min, middle, max],
        [middle, min, max],
        [max, min, middle],
    ][sector % 6].map((value) => value * 255);
};

const hslToRgb = (hsl: Color): Color => {
    const [hue, saturation, lightness] = [hsl[0] / 360, hsl[1] / 100, hsl[2] / 100];

    if (!saturation) {
        return Array(3).fill(lightness * 255);
    }

    const max = lightness < 0.5 ? lightness * (1 + saturation) : lightness + saturation - lightness * saturation;
    const min = 2 * lightness - max;

    return [hue + 1 / 3, hue, hue - 1 / 3]
        .map((value) => value < 0 ? value + 1 : value > 1 ? value - 1 : value)
        .map((value) => {
            if (6 * value < 1) {
                return min + (max - min) * 6 * value;
            }

            return 2 * value < 1 ? max : 3 * value < 2 ? min + (max - min) * (2 / 3 - value) * 6 : min;
        })
        .map((value) => value * 255);
};

const hsvToRgb = ([hue, saturation, value]: Color): Color => {
    const position = hue / 60;
    const sector = Math.floor(position);
    const fraction = position - sector;
    const [max, min, falling, rising] = [0, 1, fraction, 1 - fraction]
        .map((factor) => 255 * (value / 100) * (1 - saturation / 100 * factor));

    return [
        [max, rising, min],
        [falling, max, min],
        [min, max, rising],
        [min, falling, max],
        [rising, min, max],
        [max, min, falling],
    ][sector % 6];
};

const fromRgb: {[model: string]: Conversion} = {
    rgb: (rgb) => rgb,
    hsl: ([r, g, b]) => {
        const min = Math.min(r, g, b) / 255;
        const max = Math.max(r, g, b) / 255;
        const lightness = (min + max) / 2;

        return [
            toHue(r / 255, g / 255, b / 255),
            max === min ? 0 : (max - min) / (lightness <= 0.5 ? max + min : 2 - max - min) * 100,
            lightness * 100,
        ];
    },
    hwb: ([r, g, b]) => [
        toHue(r / 255, g / 255, b / 255),
        1 / 255 * Math.min(r, g, b) * 100,
        (1 - 1 / 255 * Math.max(r, g, b)) * 100,
    ],
    xyz: (rgb) => {
        const [r, g, b] = rgb.map((value) => toLinear(value) * 100);

        return [
            r * 0.4124564 + g * 0.3575761 + b * 0.1804375,
            r * 0.2126729 + g * 0.7151522 + b * 0.072175,
            r * 0.0193339 + g * 0.119192 + b * 0.9503041,
        ];
    },
    lab: (rgb) => xyzToLab(fromRgb.xyz(rgb)),
    lch: (rgb) => labToLch(fromRgb.lab(rgb)),
};

const labToLch = ([l, a, b]: Color): Color => [
    l,
    Math.sqrt(a * a + b * b),
    (Math.atan2(b, a) * 180 / Math.PI + 360) % 360,
];

const lchToLab = ([l, c, h]: Color): Color => [l, c * Math.cos(h * Math.PI / 180), c * Math.sin(h * Math.PI / 180)];

const oklabToRgb = (oklab: Color): Color => {
    const [lightness, a, b] = oklab.map((value) => value / 100);
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;

    return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ].map(fromLinear);
};

const oklabToXyz = (oklab: Color): Color => {
    const [lightness, a, b] = oklab.map((value) => value / 100);
    const l = (0.999999998 * lightness + 0.396337792 * a + 0.215803758 * b) ** 3;
    const m = (1.000000008 * lightness - 0.105561342 * a - 0.063854175 * b) ** 3;
    const s = (1.000000055 * lightness - 0.089484182 * a - 1.291485538 * b) ** 3;

    return [
        1.227013851 * l - 0.55779998 * m + 0.281256149 * s,
        -0.040580178 * l + 1.11225687 * m - 0.071676679 * s,
        -0.076381285 * l - 0.421481978 * m + 1.58616322 * s,
    ].map((value) => value * 100);
};

const toRgb: {[model: string]: Conversion} = {
    rgb: (rgb) => rgb,
    hsl: hslToRgb,
    hsv: hsvToRgb,
    hwb: hwbToRgb,
    cmyk: ([c, m, y, black]) => [c, m, y]
        .map((value) => 255 * (1 - Math.min(1, value / 100 * (1 - black / 100) + black / 100))),
    xyz: (xyz) => {
        const [x, y, z] = xyz.map((value) => value / 100);

        return [
            x * 3.2404542 + y * -1.5371385 + z * -0.4985314,
            x * -0.969266 + y * 1.8760108 + z * 0.041556,
            x * 0.0556434 + y * -0.2040259 + z * 1.0572252,
        ].map(fromLinear);
    },
    lab: (lab) => toRgb.xyz(labToXyz(lab)),
    lch: (lch) => toRgb.lab(lchToLab(lch)),
    oklab: oklabToRgb,
    oklch: (oklch) => oklabToRgb(lchToLab(oklch)),
    gray: ([gray]) => Array(3).fill(gray / 100 * 255),
    hex: (value) => {
        const hex = String(value).match(/[a-f\d]{6}|[a-f\d]{3}/i)?.[0] || '000000';
        const digits = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;

        return [0, 2, 4].map((index) => parseInt(digits.substring(index, index + 2), 16));
    },
};

const directConversions: {[models: string]: Conversion} = {
    lablch: labToLch,
    lchlab: lchToLab,
    oklablab: (oklab) => xyzToLab(oklabToXyz(oklab)),
    oklablch: (oklab) => labToLch(xyzToLab(oklabToXyz(oklab))),
    oklchlab: (oklch) => xyzToLab(oklabToXyz(lchToLab(oklch))),
    oklchlch: (oklch) => labToLch(xyzToLab(oklabToXyz(lchToLab(oklch)))),
    xyzlab: xyzToLab,
    xyzlch: (xyz) => labToLch(xyzToLab(xyz)),
};

const toHex = (rgb: Color) => rgb
    .map((value) => (Math.round(value) & 0xff).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();

type Converter = (...color: Array<any>) => any;

const convert: {[from: string]: {[to: string]: Converter}} = {};

Object.keys(toRgb).forEach((from) => {
    convert[from] = {};

    [...Object.keys(fromRgb), 'hex'].filter((to) => to !== from).forEach((to) => {
        convert[from][to] = (...args) => {
            const color = args[0]?.length > 1 ? args[0] : args;

            // colors outside of the range of RGB have to be kept
            const directConversion = directConversions[from + to];

            if (directConversion) {
                return directConversion(color).map(Math.round);
            }

            const rgb = toRgb[from](color);

            return to === 'hex' ? toHex(rgb) : fromRgb[to](rgb).map(Math.round);
        };
    });
});

export default convert;
