import {addEntry, getEntry} from '../../../services/registry';
import AbstractFieldFilterType from '../fieldFilterTypes/AbstractFieldFilterType';

type FieldFilterTypeClass = new (
    onChange: (value: any) => void,
    parameters: {[key: string]: unknown} | null | undefined,
    value: any,
    options?: Record<string, any>
) => AbstractFieldFilterType<any>;

class ListFieldFilterTypeRegistry {
    fieldFilterTypes: {[key: string]: FieldFilterTypeClass};
    options: {[key: string]: Record<string, any>};

    constructor() {
        this.clear();
    }

    clear() {
        this.fieldFilterTypes = {};
        this.options = {};
    }

    has(name: string) {
        return !!this.fieldFilterTypes[name];
    }

    add(name: string, FieldFilterType: FieldFilterTypeClass, options: Record<string, any> = {}) {
        addEntry(this.fieldFilterTypes, name, FieldFilterType, 'field filter type');
        this.options[name] = options;
    }

    get(name: string): FieldFilterTypeClass {
        return getEntry(this.fieldFilterTypes, name, 'field filter type');
    }

    getOptions(name: string) {
        return getEntry(this.options, name, 'option for a field filter type');
    }
}

export default new ListFieldFilterTypeRegistry();
