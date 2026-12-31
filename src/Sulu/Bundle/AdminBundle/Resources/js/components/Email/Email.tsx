import React from 'react';
import {extendable} from '../../compat/extendable';
import Input from '../Input';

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

interface EmailSelf {
    handleBlur: () => void,
    handleChange: (value?: string | null | undefined) => void,
    handleIconClick: () => void,
}

export default extendable(function Email({
    disabled,
    id,
    name,
    placeholder,
    valid,
    value,
}: Props, self: EmailSelf) {
    return (
        <Input
            disabled={disabled}
            icon="su-envelope"
            id={id}
            name={name}
            onBlur={self.handleBlur}
            onChange={self.handleChange}
            onIconClick={(value && value.length > 1 && valid) ? self.handleIconClick : undefined}
            placeholder={placeholder}
            type="email"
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
        self.handleIconClick = () => {
            const {value} = self.props;
            if (value) {
                window.location.assign('mailto:' + value);
            }
        };

        self.handleBlur = () => self.props.onBlur?.();

        self.handleChange = (value) => self.props.onChange(value);
    },
});
