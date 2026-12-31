import type {DropzoneProps, FileError, FileRejection} from './types';

const IGNORED_FILES = ['.DS_Store', 'Thumbs.db'];

/**
 * Browsers do not know the type of these files on every operating system, but it is needed to compare it with "accept".
 */
const TYPES_BY_EXTENSION = new Map(Object.entries({
    '7z': 'application/x-7z-compressed',
    ai: 'application/postscript',
    avif: 'image/avif',
    csv: 'text/csv',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    dwg: 'image/vnd.dwg',
    dxf: 'image/vnd.dxf',
    eps: 'application/postscript',
    epub: 'application/epub+zip',
    flac: 'audio/x-flac',
    geojson: 'application/geo+json',
    glb: 'model/gltf-binary',
    gltf: 'model/gltf+json',
    gpx: 'application/gpx+xml',
    gz: 'application/gzip',
    heic: 'image/heic',
    heif: 'image/heif',
    ics: 'text/calendar',
    json: 'application/json',
    kml: 'application/vnd.google-earth.kml+xml',
    md: 'text/markdown',
    mkv: 'video/x-matroska',
    mov: 'video/quicktime',
    odp: 'application/vnd.oasis.opendocument.presentation',
    ods: 'application/vnd.oasis.opendocument.spreadsheet',
    odt: 'application/vnd.oasis.opendocument.text',
    otf: 'font/otf',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    psd: 'image/vnd.adobe.photoshop',
    rar: 'application/vnd.rar',
    rtf: 'application/rtf',
    stl: 'model/stl',
    svg: 'image/svg+xml',
    tar: 'application/x-tar',
    tif: 'image/tiff',
    tiff: 'image/tiff',
    ttf: 'font/ttf',
    vcf: 'text/x-vcard',
    webp: 'image/webp',
    woff: 'font/woff',
    woff2: 'font/woff2',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    xml: 'application/xml',
    yaml: 'text/yaml',
    yml: 'text/yaml',
    zip: 'application/zip',
}));

const readAll = async(reader: FileSystemDirectoryReader): Promise<Array<File>> => {
    // a single call returns only the first entries
    const entries = await new Promise<Array<FileSystemEntry>>((resolve, reject) => reader.readEntries(resolve, reject));
    if (!entries.length) {
        return [];
    }

    return (await Promise.all([...entries.map(readEntry), readAll(reader)])).flat();
};

const readEntry = async(entry: FileSystemEntry): Promise<Array<File>> => {
    return entry.isDirectory
        ? readAll((entry as FileSystemDirectoryEntry).createReader())
        : [await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject))];
};

const readItem = async(item: DataTransferItem): Promise<Array<File>> => {
    const entry = item.webkitGetAsEntry?.();
    if (entry?.isDirectory) {
        return readEntry(entry);
    }

    const file = item.getAsFile();
    if (!file) {
        throw new Error(item + ' is not a File');
    }

    return [file];
};

/** The files of a drop, folders are read recursively. The browser allows access to the items only synchronously. */
export const getDroppedFiles = async({files, items}: DataTransfer): Promise<Array<File>> => {
    const droppedFiles = items
        ? (await Promise.all(Array.from(items).filter((item) => item.kind === 'file').map(readItem))).flat()
        : Array.from(files);

    return droppedFiles.filter((file) => !IGNORED_FILES.includes(file.name));
};

/** The value of the "accept" attribute, entries which are neither a MIME type nor a file extension are omitted. */
export const getAcceptAttribute = (accept: DropzoneProps['accept']): string | undefined => {
    return accept && Object.entries(accept).flat(2)
        .filter((type) => /^(audio|video|image|text|application)\/\*$|\w+\/[-+.\w]+|^.*\.\w+$/.test(type))
        .join(',');
};

const isAccepted = ({name, type}: File, accept: string | undefined) => {
    if (!accept || type === 'application/x-moz-file') {
        return true;
    }

    const fileName = name.toLowerCase();
    const mimeType = (type || TYPES_BY_EXTENSION.get(fileName.split('.').slice(1).pop() || '') || '').toLowerCase();

    return accept.toLowerCase().split(',').some((accepted) => {
        if (accepted.startsWith('.')) {
            return fileName.endsWith(accepted);
        }

        return accepted.endsWith('/*')
            ? mimeType.split('/')[0] === accepted.slice(0, -2)
            : mimeType === accepted;
    });
};

const formatBytes = (size: number) => size + (size === 1 ? ' byte' : ' bytes');

export const validateFiles = (
    files: Array<File>,
    {maxFiles = 0, maxSize, minSize, multiple = true}: DropzoneProps,
    accept: string | undefined
): [Array<File>, Array<FileRejection>] => {
    const acceptedFiles: Array<File> = [];
    const fileRejections: Array<FileRejection> = [];

    files.forEach((file) => {
        const errors: Array<FileError> = [];

        if (!isAccepted(file, accept)) {
            const types = (accept || '').split(',');
            errors.push({
                code: 'file-invalid-type',
                message: 'File type must be ' + (types.length > 1 ? 'one of ' : '') + types.join(', '),
            });
        }

        if (maxSize != null && file.size > maxSize) {
            errors.push({code: 'file-too-large', message: 'File is larger than ' + formatBytes(maxSize)});
        } else if (minSize != null && file.size < minSize) {
            errors.push({code: 'file-too-small', message: 'File is smaller than ' + formatBytes(minSize)});
        }

        if (errors.length) {
            fileRejections.push({errors, file});
        } else {
            acceptedFiles.push(file);
        }
    });

    // too many files reject all of them
    if (acceptedFiles.length > (multiple ? maxFiles || Infinity : 1)) {
        acceptedFiles.splice(0).forEach((file) => {
            fileRejections.push({errors: [{code: 'too-many-files', message: 'Too many files'}], file});
        });
    }

    return [acceptedFiles, fileRejections];
};
