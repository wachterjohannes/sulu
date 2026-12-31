import {addEntry, getEntry} from '../../../services/registry';
import type {ListAdapter} from '../adapters/AbstractAdapter';

class ListAdapterRegistry {
    adapters: {[key: string]: ListAdapter};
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

    add(name: string, Adapter: ListAdapter, options: Record<string, any> = {}) {
        addEntry(this.adapters, name, Adapter, 'list adapter');
        this.options[name] = options;
    }

    get(name: string): ListAdapter {
        return getEntry(this.adapters, name, 'list adapter');
    }

    getOptions(name: string) {
        return getEntry(this.options, name, 'option for a list adapter');
    }
}

export default new ListAdapterRegistry();
