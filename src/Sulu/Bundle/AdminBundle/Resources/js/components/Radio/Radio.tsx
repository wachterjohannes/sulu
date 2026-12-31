import React from 'react';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import Switch from '../Switch';
import radioStyles from './radio.scss';
import type {SwitchProps} from '../Switch';

type Props<T> = Omit<SwitchProps<T>, 'onChange' | 'skin'> & {
    onChange?: (value?: string | number) => void,
    skin: 'dark' | 'light',
};

interface RadioSelf<T extends string | number = any> {
    handleChange: (checked: boolean, value?: string | number) => void,
    props: Props<T>,
}

export default extendableGeneric(function Radio<T extends string | number>({
    disabled,
    name,
    value,
    checked,
    children,
}: Props<T>, ...[self]: Array<RadioSelf<T>>) {
    const radioClass = classNames(
        radioStyles.radio,
        radioStyles[self.props.skin],
        {
            [radioStyles.disabled]: disabled,
        }
    );

    return (
        <Switch
            checked={checked}
            className={radioClass}
            disabled={disabled}
            name={name}
            onChange={self.handleChange}
            type="radio"
            value={value}
        >
            {children}
        </Switch>
    );
}, {
    defaultProps: {
        checked: false,
        disabled: false,
        skin: 'dark',
    },
    setup(self: RadioSelf<any>) {
        self.handleChange = (checked: boolean, value?: string | number) => {
            if (self.props.onChange) {
                self.props.onChange(value);
            }
        };
    },
});
