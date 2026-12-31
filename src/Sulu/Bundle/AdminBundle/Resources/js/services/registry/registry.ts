/**
 * Adds an entry to a map of a registry, every key can only be used once.
 */
export function addEntry<T>(entries: {[key: string]: T}, key: string, entry: T, description: string) {
    if (key in entries) {
        throw new Error('The key "' + key + '" has already been used for another ' + description);
    }

    entries[key] = entry;
}

/**
 * Returns an entry from a map of a registry, throws if nothing was added with this key.
 */
export function getEntry<T>(entries: {[key: string]: T}, key: string, description: string, end = '.'): T {
    if (!(key in entries)) {
        throw new Error(
            'There is no ' + description + ' with key "' + key + '" registered' + end +
            '\n\nRegistered keys: ' + Object.keys(entries).sort().join(', ')
        );
    }

    return entries[key];
}
