import qrcode from 'qrcode-generator';
import createQRCode from '../createQRCode';

// compares the modules with the package qrcode-generator, which has been used by react-qr-code before

(qrcode as any).stringToBytes = (value: string) => Array.from(new TextEncoder().encode(value));

function createOriginalQRCode(value: string) {
    const qrCode = qrcode(0, 'L');
    qrCode.addData(value);
    qrCode.make();
    const indexes = Array.from({length: qrCode.getModuleCount()}, (item, index) => index);

    return indexes.map((row) => indexes.map((column) => qrCode.isDark(row, column)));
}

const toText = (modules: Array<Array<boolean>>) => modules
    .map((row) => row.map((module) => module ? '#' : '.').join(''))
    .join('\n');

test.each([
    '', '0', 'My value', 'https://sulu.io/en/product?a=b&c=d#e', 'Ä ö ü ß € 😀', '\n\t', '0123456789'.repeat(3),
    // eslint-disable-next-line max-len
    'otpauth://totp/sulu.localhost:admin%40example.org?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Sulu&algorithm=SHA1&digits=6',
])('Create the same modules as the package for "%s"', (value) => {
    expect(toText(createQRCode(value))).toEqual(toText(createOriginalQRCode(value)));
});

test('Create the same modules as the package for all lengths up to version 12', () => {
    for (let length = 1; length < 370; length++) {
        const value = Array.from({length}, (item,
            index) => String.fromCharCode(33 + (index * index * 7 + length * 13) % 90))
            .join('');
        expect([length, toText(createQRCode(value))]).toEqual([length, toText(createOriginalQRCode(value))]);
    }
});

test('Create the same modules as the package for all larger versions', () => {
    // the largest number of bytes for each version from 12 to 40
    const lengths = [
        367, 425, 458, 520, 586, 644, 718, 792, 858, 929, 1003, 1091, 1171, 1273, 1367, 1465, 1528, 1628, 1732, 1840,
        1952, 2068, 2188,
        2303, 2431, 2563, 2699, 2809, 2953,
    ];

    for (const length of lengths) {
        const value = Array.from({length}, (item,
            index) => String.fromCharCode(33 + (index * 31 + length) % 90)).join('');
        const modules = createQRCode(value);
        expect(modules).toHaveLength((lengths.indexOf(length) + 12) * 4 + 17);
        expect(toText(modules)).toEqual(toText(createOriginalQRCode(value)));
    }
}, 60000);

test('Throw an error if the value is too long', () => {
    expect(() => createQRCode('a'.repeat(2954))).toThrow('too long');
    expect(() => createOriginalQRCode('a'.repeat(2954))).toThrow();
});
