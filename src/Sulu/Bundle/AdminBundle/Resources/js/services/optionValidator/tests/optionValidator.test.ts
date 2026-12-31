import log from 'loglevel';
import {observable} from 'mobx';
import {
    assertOptionType,
    assertRequiredOptions,
    assertType,
    getOption,
    getRequiredOption,
    replaceDeprecatedOption,
} from '../optionValidator';

jest.mock('loglevel', () => ({
    warn: jest.fn(),
}));

test.each([
    ['array', ['value']],
    ['array', observable(['value'])],
    ['boolean', false],
    ['number', 0],
    ['object', {}],
    ['string', ''],
    ['string', undefined],
] as const)('Accept %s option with value %p', (type, value) => {
    expect(() => assertOptionType('test', value, type)).not.toThrow();
});

test.each([
    ['array', {}, 'The "test" option must be an array, but received object!'],
    ['boolean', 'true', 'The "test" option must be a boolean, but received string!'],
    ['object', null, 'The "test" option must be an object, but received object!'],
    ['string', 5, 'The "test" option must be a string, but received number!'],
] as const)('Do not accept %s option with value %p', (type, value, message) => {
    expect(() => assertOptionType('test', value, type)).toThrow(message);
});

test('Return the value of an option', () => {
    expect(getOption({test: 'value'}, 'test', 'string')).toEqual('value');
    expect(getOption({}, 'test', 'string')).toEqual(undefined);
    expect(getRequiredOption({test: 'value'}, 'test', 'string')).toEqual('value');
});

test('Throw an error if a required option is missing', () => {
    expect(() => getRequiredOption({}, 'test', 'string')).toThrow('The "test" option must be set!');
    expect(() => assertRequiredOptions({a: 'value', b: '', c: undefined}, ['a', 'b', 'c']))
        .toThrow('Missing required options: b, c');
});

test('Use the value of a deprecated option', () => {
    const options = {old: 'value'};
    replaceDeprecatedOption(options, 'old', 'new');

    expect(options).toEqual({new: 'value', old: 'value'});
    expect(log.warn).toHaveBeenCalledWith(expect.stringContaining('The "old" option is deprecated'));
});

test('Do not overwrite an option with the value of its deprecated name', () => {
    const options = {new: 'new value', old: 'value'};
    replaceDeprecatedOption(options, 'old', 'new');

    expect(options.new).toEqual('new value');
});

test('Do not log a warning if the deprecated option is not used', () => {
    replaceDeprecatedOption({}, 'old', 'new');

    expect(log.warn).not.toHaveBeenCalled();
});

test('Name the described value if it has the wrong type', () => {
    expect(() => assertType('selected type', 5, 'string'))
        .toThrow('The selected type must be a string, but received number!');
    expect(() => assertType('selected type', undefined, 'string')).toThrow(/selected type/);
    expect(() => assertType('selected type', 'default', 'string')).not.toThrow();
});
