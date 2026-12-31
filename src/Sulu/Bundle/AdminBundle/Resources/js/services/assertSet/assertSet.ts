/**
 * Throws if a value which has to exist at this point is missing or empty, so that the code after it does not send a
 * request or change a store with incomplete data.
 */
export default function assertSet<T>(value: T, name: string): asserts value is NonNullable<T> {
    if (!value) {
        throw new Error('The ' + name + ' is not set. This should not happen and is likely a bug.');
    }
}
