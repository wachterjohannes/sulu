/**
 * Splits a CSS color into its channels like the package color-parse, which CKEditor needs for its color picker. The
 * names of colors are resolved by the browser instead of a list.
 */
type ParsedColor = {
    alpha: number,
    space: string | undefined,
    values: Array<number>,
};

const units: {[unit: string]: number} = {deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360};

/** Values of 100% for the channels of a color space, all others have a maximum of 1. */
const maximums: {[space: string]: Array<number>} = {
    hsl: [100, 100, 100],
    hsv: [100, 100, 100],
    hwb: [100, 100, 100],
    lab: [100, 125, 125],
    lch: [100, 150, 360],
    oklab: [1, 0.4, 0.4],
    oklch: [1, 0.4, 360],
    rgb: [255, 255, 255],
};

const parseHex = (hex: string): ParsedColor => {
    const digits = hex.length <= 4 ? hex.replace(/./g, '$&$&') : hex;
    const [r, g, b, alpha] = [0, 2, 4, 6].map((index) => parseInt(digits.substring(index, index + 2), 16));

    return {
        alpha: digits.length === 8 ? alpha / 255 : 1,
        space: 'rgb',
        values: [r || 0, g || 0, b || 0],
    };
};

function parseName(name: string): ParsedColor {
    const context = document.createElement('canvas').getContext('2d');

    if (context && /^[a-z]+$/.test(name)) {
        // an unknown name does not change the current color
        const colors = ['#000000', '#ffffff'].map((color) => {
            context.fillStyle = color;
            context.fillStyle = name;

            return context.fillStyle;
        });

        if (name === 'transparent') {
            return {alpha: 0, space: 'rgb', values: [0, 0, 0]};
        }

        if (colors[0] === colors[1]) {
            return parseHex(colors[0].slice(1));
        }
    }

    return {alpha: 1, space: undefined, values: []};
}

export default function parse(value: any): ParsedColor {
    const color = String(value).toLowerCase();

    if (color[0] === '#') {
        return parseHex(color.slice(1));
    }

    const match = color.match(/^((?:rgb|hs[lv]|hwb)a?|cmyk|xyz|gray|(?:ok)?(?:lab|lch)|color)\s*\(([^)]*)\)/);

    if (!match) {
        return parseName(color);
    }

    const parts = match[2].trim().split(/\s*[,/]\s*|\s+/);
    const space = match[1] === 'color' ? parts.shift() || '' : match[1].replace(/a$/, '');
    const channels = space === 'cmyk' ? 4 : space === 'gray' ? 1 : 3;

    const values = parts.map((part, index) => {
        const number = part === 'none' ? 0 : parseFloat(part);

        if (part.endsWith('%')) {
            return number / 100 * (maximums[space]?.[index] ?? 1);
        }

        return number * (units[part.match(/[a-z]+$/)?.[0] || ''] ?? 1);
    });

    return {
        alpha: values.length > channels ? values.pop()! : 1,
        space,
        values,
    };
}
