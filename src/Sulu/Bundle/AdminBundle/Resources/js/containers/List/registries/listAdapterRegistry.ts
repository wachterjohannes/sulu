import AbstractAdapter from '../adapters/AbstractAdapter';

class ListAdapterRegistry {
    adapters: {[key: string]: typeof AbstractAdapter};
    options: {[key: string]: Record<string, any>};

    constructor() {
        this.clear();
    }

    clear() {
        this.adapters = {};
        this.options = {};
    }

    has(name: string) {
        return !!this.adapters[name];
    }

    add(name: string, Adapter: typeof AbstractAdapter, options: Record<string, any> = {}) {
        if (name in this.adapters) {
            throw new Error('The key "' + name + '" has already been used for another list adapter');
        }

        this.adapters[name] = Adapter;
        this.options[name] = options;
    }

    get(name: string): typeof AbstractAdapter {
        if (!(name in this.adapters)) {
            throw new Error(
                'The list adapter with the key "' + name + '" is not defined. ' +
                'You probably forgot to add it to the registry using the "add" method.' +
                '\n\nRegistered keys: ' + Object.keys(this.adapters).sort().join(', ')
            );
        }

        return this.adapters[name];
    }

    getOptions(name: string) {
        if (!(name in this.options)) {
            throw new Error(
                'There are no options for a list adapter with the key "' + name + '" registered.' +
                '\n\nRegistered keys: ' + Object.keys(this.options).sort().join(', ')
            );
        }

        return this.options[name];
    }
}

export default new ListAdapterRegistry();
