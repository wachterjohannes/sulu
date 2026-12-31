import React from 'react';
import {extendableGeneric} from '../../compat/extendable';
import Checkbox from './Checkbox';
import type {ReactElement, ReactNode} from 'react';

type Props<T> = {
    children: ReactNode,
    className?: string,
    disabled: boolean,
    onChange: (values: Array<T>) => void,
    values: Array<T>,
};

export default extendableGeneric(function CheckboxGroup<T extends string | number>(
    props: Props<T>,
    ...[self]: Array<any>
) {
    const {className, disabled, values} = props;

    return (
        <div className={className}>
            {React.Children.map(props.children as Array<ReactElement<any>>, (child) => {
                return React.cloneElement(child, {
                    checked: values.includes(child.props.value),
                    disabled,
                    onChange: self.handleChange,
                });
            })}
        </div>
    );
}, {
    defaultProps: {
        disabled: false,
    },
    setup(self) {
        self.handleChange = (checked: boolean, changedValue?: string | number | null) => {
            const {onChange, values} = self.props;

            if (checked && changedValue) {
                onChange([...values, changedValue]);
            } else {
                onChange(values.filter((value) => value !== changedValue));
            }
        };
    },
});
