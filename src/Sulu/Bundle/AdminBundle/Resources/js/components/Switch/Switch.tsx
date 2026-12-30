import React from 'react';
import classNames from 'classnames';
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

export default class Switch<T extends string | number> extends React.PureComponent<Props<T>> {
    static defaultProps = {
        checked: false,
        disabled: false,
        size: 'default',
        type: 'checkbox',
    };

    handleChange = (event: React.SyntheticEvent<HTMLInputElement>) => {
        const {onChange, value} = this.props;
        if (onChange) {
            onChange(event.currentTarget.checked, value);
        }
    };

    handleClick = (event: React.SyntheticEvent<HTMLInputElement>) => {
        event.stopPropagation();
    };

    render() {
        const {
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
        } = this.props;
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
            <label className={labelClass} onClick={this.handleClick} tabIndex={-1}>
                <span className={switchClass}>
                    <input
                        checked={checked}
                        disabled={disabled}
                        name={name}
                        onChange={this.handleChange}
                        tabIndex={tabIndex}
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
    }
}
