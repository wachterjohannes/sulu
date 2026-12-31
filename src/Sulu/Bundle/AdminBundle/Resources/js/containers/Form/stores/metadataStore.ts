import {toJS} from 'mobx';
import metadataStore from '../../../stores/metadataStore';
import type {Schema, SchemaType, SchemaTypes} from '../types';

export const FORM_TYPE = 'form';

type FormConfiguration = {
    blockSchema: Record<string, any> | null,
    typeConfiguration: Record<string, any>,
};

class MetadataStore {
    getSchemaTypes(
        formKey: string,
        metadataOptions?: Record<string, any> | null | undefined
    ): Promise<SchemaTypes | null | undefined> {
        return metadataStore.loadMetadata(FORM_TYPE, formKey, metadataOptions || undefined)
            .then((configuration) => {
                const {defaultType, types} = configuration;

                if (!types) {
                    return null;
                }

                return {
                    defaultType,
                    types: Object.keys(types).reduce<{[key: string]: SchemaType}>((transformedTypes, key) => {
                        transformedTypes[key] = {
                            key,
                            title: types[key].title || key,
                        };

                        return transformedTypes;
                    }, {}),
                };
            });
    }

    getSchema(
        formKey: string,
        type?: string | null | undefined,
        metadataOptions?: Record<string, any> | null | undefined
    ): Promise<Schema> {
        return metadataStore.loadMetadata(FORM_TYPE, formKey, metadataOptions || undefined)
            .then((configuration): FormConfiguration | Promise<FormConfiguration> => {
                const typeConfiguration = this.getTypeConfiguration(configuration, type, formKey);

                if (!typeConfiguration && type) {
                    throw new Error('Type "' + type + '" not found for the formKey "' + formKey + '"');
                }

                if (!('form' in typeConfiguration)) {
                    let errorMessage = 'There is no form schema for the formKey "' + formKey + '"';
                    if (type) {
                        errorMessage += ' for the type "' + type + '"';
                    }

                    throw new Error(errorMessage);
                }

                if (!this.hasGlobalBlock(typeConfiguration)) {
                    return {
                        typeConfiguration,
                        blockSchema: null,
                    };
                }

                return metadataStore.loadMetadata(FORM_TYPE, 'block', {}).then((blockSchema) => {
                    return {
                        typeConfiguration,
                        blockSchema,
                    };
                });
            }).then(({typeConfiguration, blockSchema}) => {
                if (!blockSchema) {
                    return typeConfiguration.form;
                }

                return this.enhanceBlockForm(typeConfiguration.form, blockSchema);
            });
    }

    enhanceBlockForm(form: Record<string, any>, blockSchema: Record<string, any>) {
        Object.keys(form).forEach((schemaFieldKey) => {
            if (form[schemaFieldKey].type === 'section') {
                form[schemaFieldKey].items = this.enhanceBlockForm(form[schemaFieldKey].items, blockSchema);

                return;
            }

            if (!form[schemaFieldKey].types) {
                return;
            }

            Object.keys(form[schemaFieldKey].types).forEach((key) => {
                if (!form[schemaFieldKey].types
                    || Object.keys(toJS(form[schemaFieldKey].types[key].form)).length > 0
                ) {
                    form[schemaFieldKey].types[key].form = this.enhanceBlockForm(
                        form[schemaFieldKey].types[key].form,
                        blockSchema
                    );

                    return;
                }

                if (form[schemaFieldKey].types && blockSchema.types[key]) {
                    form[schemaFieldKey].types[key].form = this.enhanceBlockForm(
                        blockSchema.types[key].form,
                        blockSchema
                    );
                }
            });
        });

        return form;
    }

    hasGlobalBlock(typeConfiguration: Record<string, any>): boolean {
        return undefined !== Object.keys(typeConfiguration.form).find((schemaFieldKey) => {
            if (typeConfiguration.form[schemaFieldKey].type === 'section') {
                return this.hasGlobalBlock({form: typeConfiguration.form[schemaFieldKey].items});
            }

            if (!typeConfiguration.form[schemaFieldKey].types) {
                return false;
            }

            return undefined !== Object.keys(typeConfiguration.form[schemaFieldKey].types).find((key) => {
                if (!typeConfiguration.form[schemaFieldKey].types
                    || toJS(typeConfiguration.form[schemaFieldKey].types[key].form).length > 0
                ) {
                    return false;
                }

                return !!typeConfiguration.form[schemaFieldKey].types;
            });
        });
    }

    getJsonSchema(
        formKey: string,
        type?: string | null | undefined,
        metadataOptions?: Record<string, any> | null | undefined
    ): Promise<Record<string, any>> {
        return metadataStore.loadMetadata(FORM_TYPE, formKey, metadataOptions || undefined)
            .then((configuration) => {
                const typeConfiguration = this.getTypeConfiguration(configuration, type, formKey);

                if (!('schema' in typeConfiguration)) {
                    let errorMessage = 'There is no json schema for the formKey "' + formKey + '"';
                    if (type) {
                        errorMessage += ' for the type "' + type + '"';
                    }

                    throw new Error(errorMessage);
                }

                return typeConfiguration.schema;
            });
    }

    getTypeConfiguration(configuration: Record<string, any>, type: string | null | undefined, formKey: string) {
        if (configuration.types && !type) {
            throw new Error(
                'The "' + formKey + '" configuration requires a type for loading the form schema'
            );
        }

        if (!configuration.types && type) {
            throw new Error(
                'The "' + formKey + '" configuration does not support types,'
                + ' but a type of "' + type + '" was given'
            );
        }

        return configuration.types ? configuration.types[type as string] : configuration;
    }
}

export default new MetadataStore();
