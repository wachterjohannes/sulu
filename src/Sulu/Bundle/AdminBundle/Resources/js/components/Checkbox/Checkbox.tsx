import React from 'react';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import Switch from '../Switch';
import checkboxStyles from './checkbox.scss';
import type {SwitchProps} from '../Switch';

type Props<T> = Omit<SwitchProps<T>, 'className' | 'onChange' | 'size' | 'skin' | 'tabIndex'> & {
    className?: string,
    onChange?: (checked: boolean, value?: T) => void,
    size: 'small' | 'default',
    skin: 'dark' | 'light',
    tabIndex?: number | null | undefined,
};

const CHECKED_ICON = 'su-check';

export default extendableGeneric(function Checkbox<T extends string | number>({
    size,
    skin,
    name,
    value,
    checked,
    onChange,
    children,
    className,
    disabled,
    tabIndex,
}: Props<T>) {
    const checkboxClass = classNames(
        checkboxStyles.checkbox,
        checkboxStyles[skin],
        className
    );

    return (
        <Switch
            checked={checked}
            className={checkboxClass}
            disabled={disabled}
            icon={checked ? CHECKED_ICON : undefined}
            name={name}
            onChange={onChange}
            size={size}
            tabIndex={tabIndex}
            value={value}
        >
            {children}
        </Switch>
    );
}, {
    defaultProps: {
        checked: false,
        disabled: false,
        size: 'default',
        skin: 'dark',
    },
});
