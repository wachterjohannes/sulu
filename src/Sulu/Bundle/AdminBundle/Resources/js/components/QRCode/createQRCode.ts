/**
 * Encoder for QR codes with bytes as content and the lowest error correction level "L". The result is the same as the
 * one
 * of the package "qrcode-generator".
 */

// tables of the specification for error correction level "L", the index is the version - 1
const errorCorrectionSizes = [
    7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28,
    28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
];
const blockCounts = [
    1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8,
    8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25,
];

const masks: Array<(row: number, column: number) => boolean> = [
    (row, column) => (row + column) % 2 === 0,
    (row) => row % 2 === 0,
    (row, column) => column % 3 === 0,
    (row, column) => (row + column) % 3 === 0,
    (row, column) => (Math.floor(row / 2) + Math.floor(column / 3)) % 2 === 0,
    (row, column) => row * column % 2 + row * column % 3 === 0,
    (row, column) => (row * column % 2 + row * column % 3) % 2 === 0,
    (row, column) => ((row + column) % 2 + row * column % 3) % 2 === 0,
];

const maxVersion = blockCounts.length;

/** Number of bytes including the error correction. */
function getTotalSize(version: number): number {
    let modules = (16 * version + 128) * version + 64;

    if (version > 1) {
        const alignments = Math.floor(version / 7) + 2;
        modules -= (25 * alignments - 10) * alignments - 55;
    }

    return Math.floor((version > 6 ? modules - 36 : modules) / 8);
}

const getDataSize = (version: number) => getTotalSize(version)
    - errorCorrectionSizes[version - 1] * blockCounts[version - 1];

const getHeaderSize = (version: number) => version < 10 ? 12 : 20;

function getAlignmentPositions(version: number, size: number): Array<number> {
    if (version === 1) {
        return [];
    }

    const count = Math.floor(version / 7) + 2;
    const step = version === 32 ? 26 : Math.ceil((size - 13) / (count - 1) / 2) * 2;

    return [6, ...Array.from({length: count - 1}, (value, index) => size - 7 - step * index)];
}

function multiply(value1: number, value2: number): number {
    let result = 0;

    for (let bit = 7; bit >= 0; bit--) {
        result = (result << 1) ^ ((result >>> 7) * 0x11d) ^ (((value2 >>> bit) & 1) * value1);
    }

    return result;
}

function getErrorCorrection(data: Array<number>, size: number): Array<number> {
    const divisor: Array<number> = Array(size).fill(0);
    divisor[size - 1] = 1;
    let root = 1;

    for (let i = 0; i < size; i++) {
        divisor.forEach((value, index) => {
            divisor[index] = multiply(value, root) ^ (divisor[index + 1] || 0);
        });
        root = multiply(root, 2);
    }

    return data.reduce((remainder, value) => {
        const factor = value ^ remainder[0];

        return divisor.map((coefficient, index) => (remainder[index + 1] || 0) ^ multiply(coefficient, factor));
    }, Array(size).fill(0));
}

function createData(content: Uint8Array, version: number): Array<number> {
    const bits: Array<number> = [];
    const addBits = (value: number, length: number) => {
        for (let bit = length - 1; bit >= 0; bit--) {
            bits.push((value >>> bit) & 1);
        }
    };
    const dataSize = getDataSize(version);

    addBits(4, 4);
    addBits(content.length, getHeaderSize(version) - 4);
    content.forEach((byte) => addBits(byte, 8));
    addBits(0, Math.min(4, dataSize * 8 - bits.length));
    addBits(0, (8 - bits.length % 8) % 8);

    const data = Array.from(
        {length: bits.length / 8},
        (value, index) => parseInt(bits.slice(index * 8, index * 8 + 8).join(''), 2)
    );

    for (let padding = 0xec; data.length < dataSize; padding ^= 0xec ^ 0x11) {
        data.push(padding);
    }

    const count = blockCounts[version - 1];
    const blockSize = Math.floor(dataSize / count);
    const shortBlocks = count - dataSize % count;
    let offset = 0;
    const blocks = Array.from({length: count}, (value, index) => {
        const start = offset;
        offset += blockSize + (index < shortBlocks ? 0 : 1);

        return data.slice(start, offset);
    });

    const interleave = (parts: Array<Array<number>>) => parts[parts.length - 1].flatMap(
        (value, index) => parts.filter((part) => index < part.length).map((part) => part[index])
    );

    return [
        ...interleave(blocks),
        ...interleave(blocks.map((block) => getErrorCorrection(block, errorCorrectionSizes[version - 1]))),
    ];
}

/** Appends the remainder of a polynomial division, which is used to protect the format and the version. */
function addCheckBits(value: number, divisor: number, length: number): number {
    let remainder = value << length;

    for (let bit = 31 - Math.clz32(remainder); bit >= length; bit--) {
        if ((remainder >>> bit) & 1) {
            remainder ^= divisor << (bit - length);
        }
    }

    return (value << length) | remainder;
}

function getPenalty(modules: Array<Array<boolean>>): number {
    const size = modules.length;
    const pattern = '1011101';
    let penalty = 0;
    let darkModules = 0;

    for (let row = 0; row < size; row++) {
        for (let column = 0; column < size; column++) {
            const dark = modules[row][column];
            let sameNeighbors = -1;

            for (let y = Math.max(0, row - 1); y <= Math.min(size - 1, row + 1); y++) {
                for (let x = Math.max(0, column - 1); x <= Math.min(size - 1, column + 1); x++) {
                    sameNeighbors += modules[y][x] === dark ? 1 : 0;
                }
            }

            penalty += sameNeighbors > 5 ? sameNeighbors - 2 : 0;
            darkModules += dark ? 1 : 0;

            if (
                row < size - 1
                && column < size - 1
                && modules[row][column + 1] === dark
                && modules[row + 1][column] === dark
                && modules[row + 1][column + 1] === dark
            ) {
                penalty += 3;
            }

            const isPattern = (getModule: (index: number) => boolean | undefined) => [...pattern].every(
                (value, index) => getModule(index) === (value === '1')
            );
            penalty += isPattern((index) => modules[row][column + index]) ? 40 : 0;
            penalty += isPattern((index) => modules[row + index]?.[column]) ? 40 : 0;
        }
    }

    return penalty + Math.abs(100 * darkModules / size / size - 50) / 5 * 10;
}

function createModules(data: Array<number>, version: number, mask: number, isTest: boolean): Array<Array<boolean>> {
    const size = version * 4 + 17;
    const modules: Array<Array<boolean>> = Array.from({length: size}, () => []);

    // rings around the center, the light ones are given by their distance
    const addSquare = (centerRow: number, centerColumn: number, radius: number, lightRings: Array<number>) => {
        for (let row = Math.max(0, centerRow - radius); row <= Math.min(size - 1, centerRow + radius); row++) {
            for (
                let column = Math.max(0, centerColumn - radius);
                column <= Math.min(size - 1, centerColumn + radius);
                column++
            ) {
                const distance = Math.max(Math.abs(row - centerRow), Math.abs(column - centerColumn));
                modules[row][column] = !lightRings.includes(distance);
            }
        }
    };

    addSquare(3, 3, 4, [2, 4]);
    addSquare(size - 4, 3, 4, [2, 4]);
    addSquare(3, size - 4, 4, [2, 4]);

    const positions = getAlignmentPositions(version, size);
    positions.forEach((row) => positions.forEach((column) => {
        if (modules[row][column] === undefined) {
            addSquare(row, column, 2, [1]);
        }
    }));

    for (let i = 8; i < size - 8; i++) {
        modules[i][6] = modules[6][i] = i % 2 === 0;
    }

    // the mask is chosen before the format and the version are known
    const getBit = (value: number, bit: number) => !isTest && ((value >>> bit) & 1) === 1;
    const format = addCheckBits(8 | mask, 0x537, 10) ^ 0x5412;

    for (let bit = 0; bit < 15; bit++) {
        const dark = getBit(format, bit);
        modules[bit < 6 ? bit : bit < 8 ? bit + 1 : size - 15 + bit][8] = dark;
        modules[8][bit < 8 ? size - 1 - bit : bit < 9 ? 7 : 14 - bit] = dark;
    }
    modules[size - 8][8] = !isTest;

    if (version > 6) {
        const versionBits = addCheckBits(version, 0x1f25, 12);

        for (let bit = 0; bit < 18; bit++) {
            const row = Math.floor(bit / 3);
            const column = bit % 3 + size - 11;
            modules[row][column] = modules[column][row] = getBit(versionBits, bit);
        }
    }

    let index = 0;
    let upwards = true;

    for (let right = size - 1; right > 0; right -= right === 8 ? 3 : 2) {
        for (let i = 0; i < size; i++) {
            const row = upwards ? size - 1 - i : i;

            for (const column of [right, right - 1]) {
                if (modules[row][column] === undefined) {
                    const dark = ((data[index >>> 3] >>> (7 - index % 8)) & 1) === 1;
                    modules[row][column] = dark !== masks[mask](row, column);
                    index++;
                }
            }
        }

        upwards = !upwards;
    }

    return modules;
}

/**
 * Returns the rows of the QR code, dark modules are true.
 */
export default function createQRCode(value: string): Array<Array<boolean>> {
    const content = new TextEncoder().encode(value);
    let version = 1;

    while (version <= maxVersion && getHeaderSize(version) + content.length * 8 > getDataSize(version) * 8) {
        version++;
    }

    if (version > maxVersion) {
        throw new Error('The value is too long for a QR code: ' + content.length + ' bytes.');
    }

    const data = createData(content, version);
    const penalties = masks.map((mask, index) => getPenalty(createModules(data, version, index, true)));

    return createModules(data, version, penalties.indexOf(Math.min(...penalties)), false);
}
