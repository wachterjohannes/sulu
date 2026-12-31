import React from 'react';
import {computed, decorate, isArrayLike} from 'mobx';
import log from 'loglevel';
import jexl from 'jexl';
import {extendable} from '../../compat/extendable';
import Router from '../../services/Router';
import {translate} from '../../utils';
import Form from '../../components/Form';
import conditionDataProviderRegistry from './registries/conditionDataProviderRegistry';
import fieldRegistry from './registries/fieldRegistry';
import fieldStyles from './field.scss';
import FormInspector from './FormInspector';
import type {ChangeContext, Error, ErrorCollection, SchemaEntry, Types} from './types';

type Props = {
    data: Record<string, any>,
    dataPath: string,
    error?: Error | ErrorCollection,
    formInspector: FormInspector,
    name: string,
    onChange: (name: string, value?: any, context?: ChangeContext) => void,
    onFinish: (dataPath: string, schemaPath: string) => void,
    onSuccess: (() => void) | null | undefined,
    router: Router | null | undefined,
    schema: SchemaEntry,
    schemaPath: string,
    showAllErrors: boolean,
    value?: any,
};

interface FieldSelf {
    readonly conditionData: Record<string, any>,
    readonly disabled: boolean,
    readonly visible: boolean,
    handleChange: (value?: any, context?: ChangeContext) => void,
    handleFinish: (subDataPath?: string | null | undefined, subSchemaPath?: string | null | undefined) => void,
    handleFocus: (target: EventTarget) => void,
    findErrorKeyword(error?: Error | null | undefined | ErrorCollection): string | null | undefined,
    readonly types: Types | undefined,
}

const Field = extendable(function Field(props: Props, self: FieldSelf) {
    if (!self.visible) {
        return null;
    }

    const {
        data,
        dataPath,
        error,
        formInspector,
        name,
        onSuccess,
        router,
        schema,
        schemaPath,
        showAllErrors,
        value,
    } = props;

    const {
        defaultType,
        description,
        label,
        maxOccurs,
        minOccurs,
        onInvalid,
        options: schemaOptions = {},
        required,
        type,
    } = schema;

    let FieldType;

    try {
        FieldType = fieldRegistry.get(type);
    } catch (e) {
        if (onInvalid === 'ignore') {
            return null;
        }

        log.error(e);

        return (
            <Form.Field
                colSpan={schema.colSpan}
                spaceAfter={schema.spaceAfter}
            >
                <div className={fieldStyles.fieldContainer}>
                    <div className={fieldStyles.field}>
                        <div className={fieldStyles.fieldException}>
                            <h4>Error while rendering field!</h4>
                            <p>
                                <b>Name:</b> {name}<br />
                                <b>Exception:</b> {e.toString()}
                            </p>
                        </div>
                    </div>
                </div>
            </Form.Field>
        );
    }
    const fieldTypeOptions = fieldRegistry.getOptions(type);

    const errorKeyword = self.findErrorKeyword(error);

    return (
        <Form.Field
            colSpan={schema.colSpan}
            description={description}
            error={errorKeyword ? translate('sulu_admin.error_' + errorKeyword.toLowerCase()) : undefined}
            id={dataPath}
            label={label}
            multilingual={!formInspector.localeSwitchable || schema.multilingual !== false}
            required={required}
            spaceAfter={schema.spaceAfter}
        >
            <div className={fieldStyles.fieldContainer}>
                <div className={fieldStyles.field}>
                    <FieldType
                        data={data}
                        dataPath={dataPath}
                        defaultType={defaultType}
                        disabled={self.disabled}
                        error={error}
                        fieldTypeOptions={fieldTypeOptions}
                        formInspector={formInspector}
                        label={label || name}
                        maxOccurs={maxOccurs}
                        minOccurs={minOccurs}
                        onChange={self.handleChange}
                        onFinish={self.handleFinish}
                        onFocus={self.handleFocus}
                        onSuccess={onSuccess}
                        router={router}
                        schemaOptions={schemaOptions}
                        schemaPath={schemaPath}
                        showAllErrors={showAllErrors}
                        types={self.types}
                        value={value}
                    />
                </div>
            </div>
        </Form.Field>
    );
}, {
    defaultProps: {
        showAllErrors: false,
    },
    setup(self) {
        self.handleChange = (value?: any, context?: ChangeContext) => {
            const {name, onChange} = self.props;

            if (self.disabled) {
                return;
            }

            onChange(name, value, context);
        };

        self.handleFinish = (subDataPath?: string | null | undefined, subSchemaPath?: string | null | undefined) => {
            const {dataPath, onFinish, schemaPath} = self.props;

            // if the fields are nested the field on every path should be finished
            if (subDataPath && subSchemaPath) {
                onFinish(subDataPath, subSchemaPath);
            }

            onFinish(dataPath, schemaPath);
        };

        self.handleFocus = (target: EventTarget) => {
            const {
                dataPath,
                schemaPath,
                schema: schemaEntry,
            } = self.props;

            const focusEvent = Object.assign(new Event('sulu.focus', {bubbles: true}), {detail: {
                schemaType: schemaEntry?.type,
                setValue: self.handleChange,
                getValue: () => self.props.value,
                dataPath,
                schemaPath,
                formInspector: self.props.formInspector,
            }});

            target.dispatchEvent(focusEvent);
        };
    },
    methods: {
        get conditionData(): Record<string, any> {
            const {data, dataPath, formInspector} = this.props;

            return conditionDataProviderRegistry.getAll().reduce(
                function(data, conditionDataProvider) {
                    return {...data, ...conditionDataProvider(data, dataPath, formInspector)};
                },
                {...data}
            );
        },

        get disabled(): boolean {
            const {formInspector, schema} = this.props;

            if (formInspector.locked) {
                return true;
            }

            if (!schema.disabledCondition) {
                return false;
            }

            return jexl.evalSync(schema.disabledCondition, this.conditionData);
        },

        get visible(): boolean {
            const {schema} = this.props;

            if (!schema.visibleCondition) {
                return true;
            }

            return jexl.evalSync(schema.visibleCondition, this.conditionData);
        },

        findErrorKeyword(error?: Error | null | undefined | ErrorCollection): string | null | undefined {
            if (!error) {
                return;
            }

            if (isArrayLike(error)) {
                // this happens when the error is in a block field type
                // since the error is shown on the child elements of the block we do not have to mark the block
                // separately
                return;
            }

            if (error.keyword === 'const') {
                // the const validation only makes sense in combination with other dependant constraints, since it would
                // not make sense to have a field with a single value with no possibility to change it
                // therefore we are only showing the other errors, since the const error would just confuse users
                return;
            }

            if (
                error.keyword === 'not'
                && error.schema
                && typeof error.schema === 'object'
                && (error.schema as {const?: unknown}).const === ''
            ) {
                // a mandatory field forbids an empty string with "not", which is the same as a missing value
                return 'required';
            }

            if (typeof error.keyword === 'string') {
                return error.keyword;
            }

            for (const childKey in error) {
                // this happens when it is an error collection and not a single error
                // we will find the first child error with a keyword recursively
                return this.findErrorKeyword(error[childKey]);
            }
        },

        get types(): Types | undefined {
            return this.props.schema.types;
        },
    },
});

decorate(Field, {
    conditionData: computed,
    disabled: computed,
    visible: computed,
    types: computed.struct,
});

export default Field;
