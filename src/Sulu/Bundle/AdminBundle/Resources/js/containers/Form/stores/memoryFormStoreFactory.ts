import MemoryFormStore from './MemoryFormStore';
import SchemaFormStoreDecorator from './SchemaFormStoreDecorator';
import type {IObservableValue} from 'mobx';
import type {Schema} from '../types';

class MemoryFormStoreFactory {
    createFromFormKey(
        formKey: string,
        data: Record<string, any> = {},
        locale?: IObservableValue<string> | null | undefined,
        type?: string | null | undefined,
        metadataOptions?: Record<string, any> | null | undefined,
        options?: Record<string, any> | null | undefined
    ) {
        return new SchemaFormStoreDecorator(
            (schema, jsonSchema) => new MemoryFormStore(data, schema, jsonSchema, locale, metadataOptions, options),
            formKey,
            type,
            metadataOptions
        );
    }

    createFromSchema(schema: Schema, jsonSchema: Record<string, any>, data: Record<string, any> = {}) {
        return new MemoryFormStore(data, schema, jsonSchema);
    }
}

export default new MemoryFormStoreFactory();
