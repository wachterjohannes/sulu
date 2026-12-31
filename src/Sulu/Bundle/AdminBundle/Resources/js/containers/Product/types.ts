import type {SchemaOptions} from '../Form/types';

export type Entry = {
    id: string,
    mode: 'shared' | 'variant_specific' | 'overridable',
    required: boolean,
};

// A column of the attribute table: "name" is the entry key, "type" a registered field type.
export type FieldColumn = {
    name: string,
    schemaOptions?: SchemaOptions,
    title: string,
    type: string,
};

export type Group = {
    entries: Array<{entry: Entry, item: Record<string, any>}>,
    id: string,
    subtitle?: string,
    title: string,
};
