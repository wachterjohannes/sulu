import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {SingleSelect as SingleSelectComponent} from 'sulu-admin-bundle/components';
import type {RuleTypeProps} from '../types';

type Self = {
    handleChange: (value: string) => void,
};

export default extendable(function SingleSelect(props: RuleTypeProps, self: Self) {
    const {
        options: {
            name,
            options,
        },
        value,
    } = props;

    return (
        <SingleSelectComponent onChange={self.handleChange} value={value[name]}>
            {options.map((option) => (
                <SingleSelectComponent.Option key={option.id} value={option.id}>
                    {option.name}
                </SingleSelectComponent.Option>
            ))}
        </SingleSelectComponent>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleChange = (value) => {
            const {
                onChange,
                options: {
                    name,
                },
            } = self.props;

            onChange({[name]: value});
        };
    },
});
