import React from 'react';
import {extendable} from '../../compat/extendable';
import Input from '../Input';
import type {SyntheticEvent} from 'react';
import type {InputProps} from '../Input';

type Props = {
    alignment: 'left' | 'center' | 'right',
    collapsed?: boolean,
    disabled: boolean,
    icon?: string,
    iconClassName?: string,
    iconStyle?: Record<string, any>,
    id?: string,
    inputContainerRef?: (ref?: any | null | undefined) => void,
    inputRef?: (ref?: HTMLInputElement | null | undefined) => void,
    loading?: boolean,
    max?: number | null | undefined,
    min?: number | null | undefined,
    name?: string,
    onBlur?: () => void,
    onChange: (value: number | null | undefined, event: SyntheticEvent<HTMLInputElement>) => void,
    onIconClick?: () => void,
    placeholder?: string,
    skin?: 'default' | 'dark',
    step?: number | null | undefined,
    valid: boolean,
    value: number | null | undefined,
};

interface NumberSelf {
    handleChange: (value: string | null | undefined, event: SyntheticEvent<HTMLInputElement>) => void,
}

export default extendable(function Number({
    alignment,
    collapsed,
    disabled,
    icon,
    iconClassName,
    iconStyle,
    id,
    inputContainerRef,
    inputRef,
    loading,
    max,
    min,
    name,
    onBlur,
    onIconClick,
    placeholder,
    skin,
    step,
    valid,
    value,
}: Props, self: NumberSelf) {
    return (
        <Input
            alignment={alignment}
            collapsed={collapsed}
            disabled={disabled}
            icon={icon}
            iconClassName={iconClassName}
            iconStyle={iconStyle}
            id={id}
            inputContainerRef={inputContainerRef}
            inputRef={inputRef}
            loading={loading}
            max={max}
            min={min}
            name={name}
            onBlur={onBlur}
            onChange={self.handleChange}
            onIconClick={onIconClick}
            placeholder={placeholder}
            skin={skin}
            step={step}
            type="number"
            valid={valid}
            value={value}
        />
    );
}, {
    defaultProps: {
        alignment: 'left',
        disabled: false,
        valid: true,
    },
    setup(self) {
        self.handleChange = (value, event) => {
            const number = parseFloat(value || '');

            self.props.onChange(isNaN(number) ? undefined : number, event);
        };
    },
});
