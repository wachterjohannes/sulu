export type Rgb = {a: number, b: number, g: number, r: number};
export type Hsl = {a: number, h: number, l: number, s: number};
export type Hsv = {a: number, h: number, s: number, v: number};

export type ColorState = {
    hex: string,
    hsl: Hsl,
    hsv: Hsv,
    oldHue: number,
    rgb: Rgb,
    source?: string,
};

// they are known by the canvas, but are no valid names of colors
const SYSTEM_COLORS = ['canvas', 'field', 'window'];
const BLACK: Rgb = {a: 1, b: 0, g: 0, r: 0};

let canvasContext: CanvasRenderingContext2D | null | undefined;

/** Lets the browser parse the names of colors and functions like "rgb(...)". */
const parseCssColor = (value: string): Rgb | undefined => {
    if (canvasContext === undefined) {
        canvasContext = document.createElement('canvas').getContext('2d');
    }

    if (!canvasContext || SYSTEM_COLORS.includes(value)) {
        return undefined;
    }

    // an invalid value keeps the current one
    const [color, otherColor] = ['#000', '#fff'].map((initialColor) => {
        canvasContext!.fillStyle = initialColor;
        canvasContext!.fillStyle = value;

        return String(canvasContext!.fillStyle);
    });

    if (color !== otherColor) {
        return undefined;
    }

    if (color[0] === '#') {
        return parseColor(color);
    }

    const [r, g, b, a = 1] = (color.match(/[\d.]+/g) || []).map(Number);

    return {a, b, g, r};
};

export const parseColor = (value: string): Rgb | undefined => {
    const color = value.trim().toLowerCase();
    const [, digits] = color.match(/^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/) || [];

    if (!digits) {
        return parseCssColor(color);
    }

    const [r, g, b, a = 255] = (digits.length < 6 ? digits.replace(/./g, '$&$&') : digits)
        .match(/../g)!
        .map((part) => parseInt(part, 16));

    return {a: a / 255, b, g, r};
};

/** Text of four or more than six digits would contain transparency. */
export const isValidHex = (value: string): boolean => {
    const length = value.length - (value[0] === '#' ? 1 : 0);

    return length !== 4 && length < 7 && !!parseColor(value);
};

const getHue = ({b, g, r}: Rgb, max: number, difference: number) => {
    if (!difference) {
        return 0;
    }

    const hue = max === r
        ? (g - b) / difference + (g < b ? 6 : 0)
        : max === g
            ? (b - r) / difference + 2
            : (r - g) / difference + 4;

    return hue / 6 * 360;
};

// values below 1 are rounded, although the others are exact
const getChannel = (value: number) => value > 254.999999 ? 255 : value >= 1 ? value : value >= 0.5 ? 1 : 0;
const getHexChannel = (value: number) => Math.round(value).toString(16).padStart(2, '0');

export const getColorState = (color: Rgb | undefined, oldHue: number, newHue?: number, source?: string): ColorState => {
    const {a, ...channels} = color || BLACK;
    const rgb = {
        a,
        b: getChannel(channels.b),
        g: getChannel(channels.g),
        r: getChannel(channels.r),
    };
    const relativeRgb = {a, b: rgb.b / 255, g: rgb.g / 255, r: rgb.r / 255};
    const max = Math.max(relativeRgb.r, relativeRgb.g, relativeRgb.b);
    const min = Math.min(relativeRgb.r, relativeRgb.g, relativeRgb.b);
    const difference = max - min;
    const l = (max + min) / 2;
    const s = difference ? difference / (l > 0.5 ? 2 - max - min : max + min) : 0;
    // gray has no hue on its own, the slider should stay where it is
    const h = difference ? getHue(relativeRgb, max, difference) : oldHue;
    const hex = '#' + [rgb.r, rgb.g, rgb.b].map(getHexChannel).join('');

    return {
        hex: hex === '#000000' && a === 0 ? 'transparent' : hex,
        hsl: {a, h, l, s},
        hsv: {a, h, s: max ? difference / max : 0, v: max},
        oldHue: newHue || oldHue || h,
        rgb: {
            a,
            b: Math.round(rgb.b),
            g: Math.round(rgb.g),
            r: Math.round(rgb.r),
        },
        source,
    };
};

// parts of percents are cut off after two digits
const roundShare = (value: number) => {
    const percent = Math.trunc(Math.min(100, value * 100) * 100) / 100;

    return Math.abs(percent - 100) < 0.000001 ? 1 : percent / 100;
};

const roundHue = (hue: number) => Math.abs(hue - 360) < 0.000001 ? 1 : hue / 360;

// the order of the operations matters, the results are often exactly between two integers
export const hsvToRgb = ({a, h, s, v}: Hsv): Rgb => {
    const hue = roundHue(h) * 6;
    const saturation = roundShare(s);
    const brightness = roundShare(v);

    const sector = Math.floor(hue);
    const rest = hue - sector;
    const p = brightness * (1 - saturation);
    const q = brightness * (1 - rest * saturation);
    const t = brightness * (1 - (1 - rest) * saturation);
    const [r, g, b] = [
        [brightness, t, p],
        [q, brightness, p],
        [p, brightness, t],
        [p, q, brightness],
        [t, p, brightness],
        [brightness, p, q],
    ][sector % 6];

    return {a, b: b * 255, g: g * 255, r: r * 255};
};

export const hslToRgb = ({a, h, l, s}: Hsl): Rgb => {
    const hue = roundHue(h);
    const saturation = roundShare(s);
    const lightness = roundShare(l);
    const q = lightness < 0.5
        ? lightness * (1 + saturation)
        : lightness + saturation - lightness * saturation;
    const p = 2 * lightness - q;

    const getValue = (offset: number) => {
        const position = hue + offset;
        const share = position < 0 ? position + 1 : position > 1 ? position - 1 : position;

        const value = share < 1 / 6
            ? p + (q - p) * 6 * share
            : share < 1 / 2
                ? q
                : share < 2 / 3 ? p + (q - p) * (2 / 3 - share) * 6 : p;

        return value * 255;
    };

    return {a, b: getValue(-1 / 3), g: getValue(0), r: getValue(1 / 3)};
};
