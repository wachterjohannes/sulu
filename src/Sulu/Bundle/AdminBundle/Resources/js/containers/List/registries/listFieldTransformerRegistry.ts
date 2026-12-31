import {addEntry, getEntry} from '../../../services/registry';
import type {FieldTransformer} from '../types';

class ListFieldTransformerRegistry {
    fieldTransformers: {[key: string]: FieldTransformer};

    constructor() {
        this.clear();
    }

    clear() {
        this.fieldTransformers = {};
    }

    has(name: string) {
        return !!this.fieldTransformers[name];
    }

    add(name: string, Type: FieldTransformer) {
        addEntry(this.fieldTransformers, name, Type, 'field transformer');
    }

    get(name: string): FieldTransformer {
        return getEntry(this.fieldTransformers, name, 'field transformer');
    }
}

export default new ListFieldTransformerRegistry();
