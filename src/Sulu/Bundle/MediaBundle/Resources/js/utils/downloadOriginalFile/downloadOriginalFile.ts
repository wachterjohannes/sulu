import downloadFile from '../downloadFile';

export default function downloadOriginalFile(media: {adminUrl?: string | null, url?: string | null}) {
    const url = media.adminUrl || media.url;

    if (url) {
        downloadFile(url);
    }
}
