export default function convertClassificationsFromParams(classifications?: string | null | undefined): Array<string> {
    if (!classifications) {
        return [];
    }

    return classifications.split(',').map((name) => {
        return name.trim();
    });
}
