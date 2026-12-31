import React from 'react';
import {computed, decorate} from 'mobx';
import {extendableGeneric} from '../../compat/extendable';
import Popover from './Popover';
import OptionList from './OptionList';
import type {SelectOption, Select as SelectProps} from './types';

interface SelectSelf<T extends string | null | undefined | number = any> {
    handleOptionClick: (option: SelectOption<T>) => void,
    props: SelectProps<T>,
    selectedOption: Record<string, any> | null | undefined,
}

const methods: ThisType<SelectSelf<any>> & Record<string, any> = {
    get selectedOption(): Record<string, any> | null | undefined {
        return this.props.options.find((option) => {
            return option.value === this.props.value;
        });
    },
};

const Select = extendableGeneric(function Select<T extends string | null | undefined | number>({
    className,
    disabled,
    icon,
    label,
    loading,
    options,
    showText,
    size,
    skin,
    value,
}: SelectProps<T>, ...[self]: Array<SelectSelf<T>>) {
    const buttonValue = self.selectedOption ? self.selectedOption.label : label;

    return (
        <Popover
            className={className}
            disabled={disabled}
            icon={icon}
            label={showText ? buttonValue : undefined}
            loading={loading}
            size={size}
            skin={skin}
        >
            {(onClose) => (
                <OptionList
                    onClose={onClose}
                    onOptionClick={self.handleOptionClick}
                    options={options}
                    size={size}
                    skin={skin}
                    value={value}
                />
            )}
        </Popover>
    );
}, {
    defaultProps: {
        showText: true,
    },
    methods,
    setup(self: SelectSelf<any>) {
        self.handleOptionClick = (option) => {
            self.props.onChange(option.value);
        };
    },
});

decorate(Select, {
    selectedOption: computed,
});

export default Select;
