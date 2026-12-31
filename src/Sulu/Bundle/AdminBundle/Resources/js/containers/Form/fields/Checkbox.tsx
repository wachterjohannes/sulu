import React from 'react';
import {computed, decorate} from 'mobx';
import {extendable} from '../../../compat/extendable';
import CheckboxComponent from '../../../components/Checkbox';
import Toggler from '../../../components/Toggler';
import Heading from './Heading';
import type {FieldTypeProps} from '../../../types';
import type {SchemaOption, SchemaOptions} from '../types';

interface CheckboxSelf {
    readonly schemaOptions: SchemaOptions,
    readonly label: string | undefined,
    readonly skin: SchemaOption['value'],
    readonly type: SchemaOption['value'],
    handleChange: (checked: boolean) => void,
    handleHeadingChange: () => void,
}

const Checkbox = extendable(function Checkbox(props: FieldTypeProps<boolean>, self: CheckboxSelf) {
    const {
        disabled,
        value,
    } = props;

    const field = self.type === 'toggler'
        ? (
            <Toggler
                checked={!!value}
                disabled={!!disabled}
                onChange={self.handleChange}
            >
                {self.skin !== 'heading' && self.label}
            </Toggler>
        )
        : (
            <CheckboxComponent
                checked={!!value}
                disabled={!!disabled}
                onChange={self.handleChange}
            >
                {self.skin !== 'heading' && self.label}
            </CheckboxComponent>
        );

    if (self.skin === 'heading') {
        return (
            <Heading
                {...props}
                onChange={self.handleHeadingChange}
                value={undefined}
            >
                {field}
            </Heading>
        );
    }

    return field;
}, {
    setup(self) {
        self.handleChange = (checked: boolean) => {
            const {onChange, onFinish} = self.props;
            onChange(checked);
            onFinish();
        };

        self.handleHeadingChange = () => {};

        const {onChange, schemaOptions, value} = self.props;

        const {
            default_value: {
                value: defaultValue,
            } = {},
        } = schemaOptions;

        if (defaultValue === undefined || defaultValue === null) {
            return;
        }

        if (typeof defaultValue !== 'boolean') {
            throw new Error('The "default_value" schema option must be a boolean if given!');
        }

        if (value === undefined) {
            onChange(defaultValue, {isDefaultValue: true});
        }
    },
    methods: {
        get schemaOptions(): SchemaOptions {
            return this.props.schemaOptions;
        },

        get label(): string | undefined {
            return this.schemaOptions.label?.title;
        },

        get skin(): SchemaOption['value'] {
            return this.schemaOptions.skin?.value;
        },

        get type(): SchemaOption['value'] {
            return this.schemaOptions.type?.value;
        },
    },
});

decorate(Checkbox, {
    schemaOptions: computed,
    label: computed,
    skin: computed,
    type: computed,
});

export default Checkbox;
