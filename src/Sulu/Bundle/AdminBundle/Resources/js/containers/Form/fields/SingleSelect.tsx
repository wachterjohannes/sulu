import React from 'react';
import {isArrayLike, toJS} from 'mobx';
import {extendable} from '../../../compat/extendable';
import SingleSelectComponent from '../../../components/SingleSelect';
import type {FieldTypeProps} from '../../../types';

interface SingleSelectSelf {
    handleChange: (value: string | number) => void,
}

export default extendable(function SingleSelect(props: FieldTypeProps<string | number>, self: SingleSelectSelf) {
    const {schemaOptions, disabled, value} = props;
    const values = toJS(schemaOptions.values);

    if (!values || !isArrayLike(values.value)) {
        throw new Error('The "values" schema option of the SingleSelect field-type must be an array!');
    }

    return (
        <SingleSelectComponent disabled={!!disabled} onChange={self.handleChange} value={value}>
            {values.value.map(({name: value, title}, index) => {
                if (typeof value !== 'string' && typeof value !== 'number' && value !== undefined) {
                    throw new Error(
                        'The children of "values" must only contain values of type string, number or undefined!'
                    );
                }

                // it is not possible to define a param without a name in a form xml. to allow for creating an
                // empty option, we use undefined as value if the name of a param is an empty string in the xml
                const normalizedValue = value === '' ? undefined : value;

                return (
                    <SingleSelectComponent.Option key={index} value={normalizedValue}>
                        {(title || value) as string}
                    </SingleSelectComponent.Option>
                );
            })}
        </SingleSelectComponent>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleChange = (value: string | number) => {
            const {onChange, onFinish} = self.props;

            onChange(value);
            onFinish();
        };

        const {onChange, schemaOptions, value} = self.props;

        const {
            default_value: {
                value: defaultValue,
            } = {},
        } = schemaOptions;

        if (defaultValue === undefined || defaultValue === null || defaultValue === '') {
            return;
        }

        if (typeof defaultValue !== 'number' && typeof defaultValue !== 'string') {
            throw new Error('The "default_value" schema option must be a string or a number!');
        }

        if (value === undefined) {
            onChange(defaultValue, {isDefaultValue: true});
        }
    },
});
