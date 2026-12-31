import React from 'react';
import {computed, decorate, isArrayLike} from 'mobx';
import {extendable} from '../../../compat/extendable';
import MultiSelectComponent from '../../../components/MultiSelect';
import type {FieldTypeProps} from '../../../types';
import type {IObservableArray} from 'mobx';

type Props = FieldTypeProps<Array<string | number> | null | undefined>;

interface SelectSelf {
    readonly values: Array<any> | IObservableArray<any>,
    handleChange: (value: Array<string | number>) => void,
}

const Select = extendable(function Select(props: Props, self: SelectSelf) {
    const {disabled, value} = props;

    return (
        <MultiSelectComponent disabled={!!disabled} onChange={self.handleChange} values={value || []}>
            {self.values.map(({name: value, title}) => {
                if (typeof value !== 'string' && typeof value !== 'number') {
                    throw new Error('The children of "values" must only contain values of type string or number!');
                }

                return (
                    <MultiSelectComponent.Option key={value} value={value}>
                        {title}
                    </MultiSelectComponent.Option>
                );
            })}
        </MultiSelectComponent>
    );
}, {
    setup(self) {
        self.handleChange = (value: Array<string | number>) => {
            const {onChange, onFinish} = self.props;

            const allowedValues = self.values.map((value) => value.name);
            const filteredValue = value.filter((v) => allowedValues.includes(v));

            onChange(filteredValue.length > 0 ? filteredValue : undefined);
            onFinish();
        };

        const {onChange, schemaOptions, value} = self.props;

        const {
            default_values: {
                value: defaultOptions,
            } = {},
        } = schemaOptions;

        if (defaultOptions === undefined || defaultOptions === null) {
            return;
        }

        if (!isArrayLike(defaultOptions)) {
            throw new Error('The "default_values" schema option must be an array!');
        }

        const defaultValues = defaultOptions.map(({name: defaultValue}) => {
            if (typeof defaultValue !== 'number' && typeof defaultValue !== 'string') {
                throw new Error('A single schema option of "default_values" must be a string or number');
            }

            return defaultValue;
        });

        if (value === undefined) {
            onChange(defaultValues, {isDefaultValue: true});
        }
    },
    methods: {
        get values(): Array<any> | IObservableArray<any> {
            const {values} = this.props.schemaOptions;

            if (!values || !isArrayLike(values.value)) {
                throw new Error('The "values" option has to be set for the Select FieldType');
            }

            return values.value;
        },
    },
});

decorate(Select, {
    values: computed,
});

export default Select;
