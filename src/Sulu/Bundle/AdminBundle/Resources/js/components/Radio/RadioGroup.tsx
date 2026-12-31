import React from 'react';
import {extendable} from '../../compat/extendable';
import Radio from './Radio';
import type {ComponentProps, ReactElement, ReactNode} from 'react';

type Props = {
    children: ReactNode,
    className?: string,
    disabled: boolean,
    onChange?: (value?: string | null | undefined | number) => void,
    value: string,
};

export default extendable(function RadioGroup({children, className, disabled, onChange, value}: Props) {
    return (
        <div className={className}>
            {React.Children.map(children as ReactElement<ComponentProps<typeof Radio>>[], (child) => (
                React.cloneElement(child, {
                    checked: !!value && child.props.value === value,
                    disabled,
                    onChange,
                })
            ))}
        </div>
    );
}, {
    defaultProps: {
        disabled: false,
    },
});
