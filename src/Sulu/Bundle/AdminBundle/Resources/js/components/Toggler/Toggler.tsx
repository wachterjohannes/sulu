import React from 'react';
import {extendableGeneric} from '../../compat/extendable';
import Switch from '../Switch';
import togglerStyles from './toggler.scss';
import type {SwitchProps} from '../Switch';

type Props<T> = Omit<SwitchProps<T>, 'onChange'> & {
    onChange?: (checked: boolean, value?: string | number) => void,
};

export default extendableGeneric(function Toggler<T extends string | number>({
    disabled,
    name,
    value,
    checked,
    children,
    onChange,
}: Props<T>) {
    return (
        <Switch
            checked={checked}
            className={togglerStyles.toggler}
            disabled={disabled}
            name={name}
            onChange={onChange}
            value={value}
        >
            {children}
        </Switch>
    );
}, {
    defaultProps: {
        checked: false,
        disabled: false,
    },
});
