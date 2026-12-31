import {addEntry, getEntry} from '../../../services/registry';
import type {ComponentType} from 'react';
import type {FieldTypeProps} from '../types';

class FieldRegistry {
    fields: {[key: string]: ComponentType<FieldTypeProps<any>>};
    options: {[key: string]: Record<string, any>};

    constructor() {
        this.clear();
    }

    clear() {
        this.fields = {};
        this.options = {};
    }

    add(name: string, field: ComponentType<any>, options: Record<string, any> = {}) {
        addEntry(this.fields, name, field, 'field');
        this.options[name] = options;
    }

    get(name: string) {
        return getEntry(this.fields, name, 'field');
    }

    getOptions(name: string) {
        return getEntry(this.options, name, 'option for a field');
    }

    has(name: string) {
        return name in this.fields;
    }
}

export default new FieldRegistry();
