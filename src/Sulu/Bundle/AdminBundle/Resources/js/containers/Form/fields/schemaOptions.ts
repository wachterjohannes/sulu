import {assertOptionType, getRequiredOption} from '../../../services/optionValidator';
import type {SchemaOption, SchemaOptions} from '../types';

interface SchemaOptionTypes {
    array: Array<SchemaOption>,
    boolean: boolean,
    string: string,
}

/**
 * Returns the value of a schema option, throws if it was configured with another type.
 */
export function getSchemaOption<T extends keyof SchemaOptionTypes>(
    schemaOptions: SchemaOptions | undefined,
    name: string,
    type: T
): SchemaOptionTypes[T] | undefined {
    const value = schemaOptions?.[name]?.value;
    assertOptionType(name, value, type);

    return value as SchemaOptionTypes[T] | undefined;
}

/**
 * Returns the value of a schema option as integer. The XML configuration also delivers numbers as strings.
 */
export function getIntegerSchemaOption(schemaOptions: SchemaOptions | undefined, name: string): number | undefined {
    const value = schemaOptions?.[name]?.value;

    if (value !== undefined && isNaN(Number(value))) {
        assertOptionType(name, value, 'number');
    }

    return value ? parseInt(String(value)) : undefined;
}

/**
 * Returns the names of a list of schema options, throws if the list is configured but empty.
 */
export function getSchemaOptionNames(
    schemaOptions: SchemaOptions | undefined,
    name: string
): Array<string> | undefined {
    if (!schemaOptions?.[name]?.value) {
        return undefined;
    }

    const entries = getSchemaOption(schemaOptions, name, 'array')!;

    if (entries.length === 0) {
        throw new Error('The "' + name + '" option must contain some values!');
    }

    return entries.map((entry) => getRequiredOption(entry, 'name', 'string'));
}
