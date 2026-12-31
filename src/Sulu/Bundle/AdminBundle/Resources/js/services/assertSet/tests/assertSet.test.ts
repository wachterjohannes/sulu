import assertSet from '../assertSet';

test.each([undefined, null, ''])('Throw an error for the missing value %p', (value) => {
    expect(() => assertSet(value, 'moveId')).toThrow('The moveId is not set. This should not happen');
});

test.each(['id', 5, {}, []])('Accept the value %p', (value) => {
    expect(() => assertSet(value, 'moveId')).not.toThrow();
});
