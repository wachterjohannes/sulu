import React from 'react';
import {action} from 'mobx';
import jsonpointer from 'json-pointer';
import {extendable} from '../../compat/extendable';
import Form from '../../components/Form';
import Router from '../../services/Router';
import Field from './Field';
import FormInspector from './FormInspector';
import Section from './Section';
import type {ReactElement} from 'react';
import type {ErrorCollection, Schema, SchemaEntry, ChangeContext} from './types';

type Props = {
    data: Record<string, any>,
    dataPath: string,
    errors?: ErrorCollection,
    formInspector: FormInspector,
    onChange: (name: string, value?: any, context?: ChangeContext) => void,
    onFieldFinish: ((dataPath: string, schemaPath: string) => void) | null | undefined,
    onSuccess: (() => void) | null | undefined,
    router: Router | null | undefined,
    schema: Schema,
    schemaPath: string,
    showAllErrors: boolean,
    value: Record<string, any>,
};

interface RendererSelf {
    handleFieldFinish: (dataPath: string, schemaPath: string) => void,
    renderSection(schemaField: SchemaEntry, schemaKey: string, schemaPath: string): React.JSX.Element,
    renderField(schemaField: SchemaEntry, schemaKey: string, schemaPath: string): React.JSX.Element,
    renderItem(
        schemaField: SchemaEntry,
        schemaKey: string,
        schemaPath: string
    ): ReactElement<typeof Field | typeof Section> | null | undefined,
}

export default extendable(function Renderer(props: Props, self: RendererSelf) {
    const {
        schema,
        schemaPath,
    } = props;
    const schemaKeys = Object.keys(schema);

    return (
        <Form>
            {schemaKeys.map((schemaKey) => self.renderItem(
                schema[schemaKey],
                schemaKey,
                schemaPath + '/' + schemaKey
            ))}
        </Form>
    );
}, {
    defaultProps: {
        showAllErrors: false,
    },
    setup(self) {
        self.handleFieldFinish = action((dataPath: string, schemaPath: string) => {
            const {onFieldFinish} = self.props;

            if (onFieldFinish) {
                onFieldFinish(dataPath, schemaPath);
            }
        });
    },
    methods: {
        renderSection(schemaField: SchemaEntry, schemaKey: string, schemaPath: string) {
            const {data, dataPath, formInspector} = this.props;
            const {items} = schemaField;

            return (
                <Section
                    data={data}
                    dataPath={dataPath + '/' + schemaKey}
                    formInspector={formInspector}
                    key={schemaKey}
                    name={schemaKey}
                    schema={schemaField}
                >
                    {!!items &&
                        Object.keys(items).map((key) => this.renderItem(items[key], key, schemaPath + '/items/' + key))
                    }
                </Section>
            );
        },

        renderField(schemaField: SchemaEntry, schemaKey: string, schemaPath: string) {
            const {
                data,
                dataPath,
                errors,
                formInspector,
                onChange,
                onSuccess,
                router,
                showAllErrors,
                value,
            } = this.props;
            const itemDataPath = dataPath + '/' + schemaKey;

            const schemaError = errors && jsonpointer.has(errors, '/' + schemaKey)
                ? jsonpointer.get(errors, '/' + schemaKey)
                : undefined;
            const error = (showAllErrors || formInspector.isFieldModified(itemDataPath)) && schemaError
                ? schemaError
                : undefined;

            return (
                <Field
                    data={data}
                    dataPath={itemDataPath}
                    error={error}
                    formInspector={formInspector}
                    key={schemaKey + '_' + schemaField.type}
                    name={schemaKey}
                    onChange={onChange}
                    onFinish={this.handleFieldFinish}
                    onSuccess={onSuccess}
                    router={router}
                    schema={schemaField}
                    schemaPath={schemaPath}
                    showAllErrors={showAllErrors}
                    value={jsonpointer.has(value, '/' + schemaKey)
                        ? jsonpointer.get(value, '/' + schemaKey)
                        : undefined
                    }
                />
            );
        },

        renderItem(
            schemaField: SchemaEntry,
            schemaKey: string,
            schemaPath: string
        ): ReactElement<typeof Field | typeof Section> | null | undefined {
            if (schemaField.type === 'section') {
                return this.renderSection(schemaField, schemaKey, schemaPath);
            }

            return this.renderField(schemaField, schemaKey, schemaPath);
        },
    },
});
