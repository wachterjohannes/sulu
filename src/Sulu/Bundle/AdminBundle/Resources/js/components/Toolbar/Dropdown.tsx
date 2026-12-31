import React from 'react';
import {extendable} from '../../compat/extendable';
import Popover from './Popover';
import OptionList from './OptionList';
import type {DropdownOption, Dropdown as DropdownProps} from './types';

interface DropdownSelf {
    handleOptionListClick: (option: DropdownOption) => void,
    props: DropdownProps,
}

export default extendable(function Dropdown({
    icon,
    size,
    skin,
    label,
    options,
    disabled,
    loading,
    showText,
}: DropdownProps, self: DropdownSelf) {
    const allChildrenDisabled = options.every((option) => option.disabled);

    return (
        <Popover
            disabled={disabled || allChildrenDisabled}
            icon={icon}
            label={showText ? label : undefined}
            loading={loading}
            size={size}
            skin={skin}
        >
            {(onClose) => (
                <OptionList
                    onClose={onClose}
                    onOptionClick={self.handleOptionListClick}
                    options={options}
                    skin={skin}
                />
            )}
        </Popover>
    );
}, {
    defaultProps: {
        showText: true,
    },
    setup(self) {
        self.handleOptionListClick = (option: DropdownOption) => {
            if (option.onClick) {
                option.onClick();
            }
        };
    },
});
