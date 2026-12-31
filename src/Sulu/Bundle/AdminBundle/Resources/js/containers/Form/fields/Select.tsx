import React from 'react';
import {computed, decorate} from 'mobx';
import {extendable} from '../../../compat/extendable';
import MultiSelectComponent from '../../../components/MultiSelect';
import {assertOptionType, assertType, getRequiredOption} from '../../../services/optionValidator';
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
    alwaysRenders: true,
    setup(self) {
        self.handleChange = (value: Array<string | number>) => {
            const {onChange, onFinish} = self.props;

            const allowedValues = self.values.map((value) => value.name);
            const filteredValue = value.filter((v) => allowedValues.includes(v));

            onChange(filteredValue.length > 0 ? filteredValue : undefined);
            onFinish();
        };

        const {onChange, schemaOptions, value} = self.props;

        const defaultOptions = schemaOptions.default_values?.value ?? undefined;
        assertOptionType('default_values', defaultOptions, 'array');

        const defaultValues = defaultOptions?.map(({name}) => {
            if (typeof name !== 'number') {
                assertType('name of an entry in the "default_values" option', name, 'string');
            }

            return name;
        });

        if (value === undefined && defaultValues) {
            onChange(defaultValues, {isDefaultValue: true});
        }
    },
    methods: {
        get values(): Array<any> | IObservableArray<any> {
            return getRequiredOption({values: this.props.schemaOptions.values?.value}, 'values', 'array');
        },
    },
});

decorate(Select, {
    values: computed,
});

export default Select;
