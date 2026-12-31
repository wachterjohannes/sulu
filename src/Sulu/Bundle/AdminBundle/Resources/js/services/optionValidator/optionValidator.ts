import log from 'loglevel';
import {isArrayLike} from 'mobx';

interface OptionTypes {
    array: Array<any>,
    boolean: boolean,
    number: number,
    object: Record<string, any>,
    string: string,
}

type OptionType = keyof OptionTypes;

/**
 * Throws if a value does not have the expected type. The description names the value in the message.
 */
export function assertType<T extends OptionType>(
    description: string,
    value: unknown,
    type: T
): asserts value is OptionTypes[T] {
    if (type === 'array' ? !isArrayLike(value) : value === null || typeof value !== type) {
        throw new Error(
            'The ' + description + ' must be ' + (/^[ao]/.test(type) ? 'an ' : 'a ') + type +
            ', but received ' + typeof value + '!'
        );
    }
}

/**
 * Throws if the value of an option was configured, but does not have the expected type.
 */
export function assertOptionType<T extends OptionType>(
    name: string,
    value: unknown,
    type: T
): asserts value is OptionTypes[T] | undefined {
    if (value !== undefined) {
        assertType('"' + name + '" option', value, type);
    }
}

/**
 * Returns the value of an option, which is allowed to be missing.
 */
export function getOption<T extends OptionType>(
    options: {[key: string]: unknown},
    name: string,
    type: T
): OptionTypes[T] | undefined {
    const value = options[name];
    assertOptionType(name, value, type);

    return value;
}

/**
 * Returns the value of an option, throws if it is missing.
 */
export function getRequiredOption<T extends OptionType>(
    options: {[key: string]: unknown},
    name: string,
    type: T
): OptionTypes[T] {
    const value = getOption(options, name, type);

    if (value === undefined) {
        throw new Error('The "' + name + '" option must be set!');
    }

    return value;
}

/**
 * Throws if one of the options is missing or empty.
 */
export function assertRequiredOptions(options: {[key: string]: unknown}, names: Array<string>) {
    const missingOptions = names.filter((name) => !options[name]);

    if (missingOptions.length > 0) {
        throw new Error('Missing required options: ' + missingOptions.join(', '));
    }
}

/**
 * Uses the value of a deprecated option for the option replacing it, unless that one is set as well.
 */
export function replaceDeprecatedOption(options: {[key: string]: unknown}, deprecatedName: string, name: string) {
    if (!options[deprecatedName]) {
        return;
    }

    log.warn(
        'The "' + deprecatedName + '" option is deprecated and will be removed. Use the "' + name + '" option instead.'
    );

    if (!options[name]) {
        options[name] = options[deprecatedName];
    }
}
