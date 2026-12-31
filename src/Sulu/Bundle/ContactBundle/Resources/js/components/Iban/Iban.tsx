import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Input} from 'sulu-admin-bundle/components';

type Props = {
    disabled: boolean,
    id?: string,
    name?: string,
    onBlur?: () => void,
    onChange: (value?: string | null | undefined) => void,
    placeholder?: string,
    valid: boolean,
    value: string | null | undefined,
};

interface IbanSelf {
    handleBlur: () => void,
    handleChange: (value?: string | null | undefined) => void,
}

const Iban = extendable(function Iban(props: Props, self: IbanSelf) {
    const {
        id,
        valid,
        disabled,
        name,
        placeholder,
        value,
    } = props;

    return (
        <Input
            disabled={disabled}
            icon="su-credit-card"
            id={id}
            name={name}
            onBlur={self.handleBlur}
            onChange={self.handleChange}
            placeholder={placeholder}
            type="text"
            valid={valid}
            value={value}
        />
    );
}, {
    defaultProps: {
        disabled: false,
        valid: true,
    },
    setup(self) {
        self.handleBlur = () => {
            const {onBlur} = self.props;

            if (onBlur) {
                onBlur();
            }
        };

        self.handleChange = (value?: string | null | undefined) => {
            const {onChange} = self.props;

            onChange(value);
        };
    },
});

export default Iban;
