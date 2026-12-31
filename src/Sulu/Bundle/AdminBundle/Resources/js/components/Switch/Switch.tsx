import React from 'react';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import Icon from '../Icon';
import switchStyles from './switch.scss';
import type {SwitchProps} from './types';

type Props<T> = Omit<SwitchProps<T>, 'className' | 'icon' | 'onChange' | 'size' | 'tabIndex' | 'type'> & {
    className?: string,
    icon?: string,
    onChange?: (checked: boolean, value?: T) => void,
    size: 'small' | 'default',
    tabIndex?: number | null | undefined,
    type: string,
};

interface SwitchSelf<T extends string | number = any> {
    handleChange: (event: React.SyntheticEvent<HTMLInputElement>) => void,
    handleClick: (event: React.SyntheticEvent) => void,
    props: Props<T>,
}

export default extendableGeneric(function Switch<T extends string | number>({
    icon,
    type,
    name,
    value,
    checked,
    children,
    className,
    disabled,
    size,
    tabIndex,
}: Props<T>, ...[self]: Array<SwitchSelf<T>>) {
    const labelClass = classNames(
        switchStyles.label,
        {
            [switchStyles.disabled]: disabled,
        },
        size !== 'default' ? switchStyles[size] : null
    );

    const switchClass = classNames(
        switchStyles.switch,
        {
            [switchStyles.disabled]: disabled,
        },
        className
    );

    return (
        <label className={labelClass} onClick={self.handleClick} tabIndex={-1}>
            <span className={switchClass}>
                <input
                    checked={checked}
                    disabled={disabled}
                    name={name}
                    onChange={self.handleChange}
                    tabIndex={tabIndex ?? undefined}
                    type={type}
                    value={value}
                />
                <span>
                    {icon &&
                        <Icon name={icon} />
                    }
                </span>
            </span>
            {children &&
                <div>{children}</div>
            }
        </label>
    );
}, {
    defaultProps: {
        checked: false,
        disabled: false,
        size: 'default',
        type: 'checkbox',
    },
    setup(self: SwitchSelf<any>) {
        self.handleChange = (event: React.SyntheticEvent<HTMLInputElement>) => {
            const {onChange, value} = self.props;
            if (onChange) {
                onChange(event.currentTarget.checked, value);
            }
        };

        self.handleClick = (event: React.SyntheticEvent) => {
            event.stopPropagation();
        };
    },
});
