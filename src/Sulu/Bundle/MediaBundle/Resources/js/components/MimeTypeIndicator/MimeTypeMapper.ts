const createType = (name: string, backgroundColor: string = '#585858') => ({
    icon: `fa-file-${name}-o`,
    backgroundColor,
});

const word = createType('word', '#2c5897');
const excel = createType('excel', '#00723a');
const powerpoint = createType('powerpoint', '#d14628');

const mapping: Record<string, {backgroundColor: string, icon: string}> = {
    'image': createType('image', '#f67e00'),
    'audio': createType('audio', '#f67e00'),
    'video': createType('video', '#f67e00'),
    'text': createType('text'),

    // documents
    'application/pdf': createType('pdf', '#bb0806'),
    'application/rtf': createType('text'),
    'text/html': createType('code', '#67217a'),
    'application/json': createType('code'),
    'application/msword': word,
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': word,
    'application/vnd.ms-excel': excel,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': excel,
    'application/vnd.ms-powerpoint': powerpoint,
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': powerpoint,

    // archives
    'application/gzip': createType('archive'),
    'application/zip': createType('archive'),
};

export default class MimeTypeMapper {
    static get(mimeType: string) {
        return mapping[mimeType] || mapping[mimeType.split('/')[0]] || {
            icon: 'fa-file-o',
            backgroundColor: '#585858',
        };
    }
}
