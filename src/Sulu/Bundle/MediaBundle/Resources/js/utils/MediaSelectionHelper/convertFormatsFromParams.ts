import type {SchemaOption} from 'sulu-admin-bundle/containers';

/**
 * @internal
 */
export default function convertFormatsFromParams(formats?: Array<SchemaOption> | null | undefined): Array<string> {
    if (!formats) {
        return [];
    }

    return formats.map(({name}) => String(name));
}
