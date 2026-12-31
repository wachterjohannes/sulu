import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Input as InputComponent} from 'sulu-admin-bundle/components';
import type {RuleTypeProps} from '../types';

type Self = {
    handleChange: (value?: string | null | undefined) => void,
};

export default extendable(function Input(props: RuleTypeProps, self: Self) {
    const {
        options: {
            name,
        },
        value,
    } = props;

    return (
        <InputComponent onChange={self.handleChange} value={value[name]} />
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
