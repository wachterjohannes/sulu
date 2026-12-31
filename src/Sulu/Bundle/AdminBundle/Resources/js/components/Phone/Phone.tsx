import React from 'react';
import {extendable} from '../../compat/extendable';
import Input from '../Input';

type Props = {
    disabled: boolean,
    id?: string,
    name?: string,
    onBlur?: () => void,
    onChange: (value: string | null | undefined, event: React.SyntheticEvent<HTMLInputElement>) => void,
    placeholder?: string,
    valid: boolean,
    value: string | null | undefined,
};

interface PhoneSelf {
    handleIconClick: () => void,
    props: Props,
}

export default extendable(function Phone({
    id,
    valid,
    disabled,
    name,
    placeholder,
    onBlur,
    onChange,
    value,
}: Props, self: PhoneSelf) {
    return (
        <Input
            disabled={disabled}
            icon="su-phone"
            id={id}
            name={name}
            onBlur={onBlur}
            onChange={onChange}
            onIconClick={(value && value.length > 1) ? self.handleIconClick : undefined}
            placeholder={placeholder}
            type="tel"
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
            if (!value) {
                return;
            }

            window.location.assign('tel:' + value);
        };
    },
});
