import {addEntry, getEntry} from '../registry';

test('Add and get an entry', () => {
    const entries = {};
    addEntry(entries, 'test', 'value', 'field');

    expect(getEntry(entries, 'test', 'field')).toEqual('value');
});

test('Throw an error if a key is used twice', () => {
    expect(() => addEntry({test: 'value'}, 'test', 'other', 'field'))
        .toThrow('The key "test" has already been used for another field');
});

test('Throw an error naming the registered keys if the key does not exist', () => {
    expect(() => getEntry({b: 1, a: 2}, 'test', 'field'))
        .toThrow(/There is no field with key "test" registered[^]*Registered keys: a, b/);
});
