import React from 'react';
import {extendableGeneric} from '../../compat/extendable';
import Select from '../Select';
import {translate} from '../../utils/Translator';
import type {ReactElement} from 'react';
import type {SelectProps} from '../Select';

type Props<T extends string | number> = Omit<SelectProps<T>, 'onChange' | 'value'> & {
    onChange?: (value: T) => void,
    value: T | null | undefined,
};

interface SingleSelectSelf<T extends string | number = any> {
    displayValue: string,
    handleSelect: (value: T) => void,
    isOptionSelected: (option: ReactElement<any>) => boolean,
    props: Props<T>,
}

const methods: ThisType<SingleSelectSelf<any>> & Record<string, any> = {
    get displayValue(): string {
        let displayValue = translate('sulu_admin.please_choose');

        React.Children.forEach(this.props.children, (child?: any) => {
            if (!child || child.type !== SingleSelect.Option) {
                return;
            }

            if (this.props.value == child.props.value) {
                displayValue = child.props.children;
            }
        });

        return displayValue;
    },
};

const SingleSelect = extendableGeneric(function SingleSelect<T extends string | number>(
    {children, disabled, icon, skin}: Props<T>,
    ...[self]: Array<SingleSelectSelf<T>>
) {
    return (
        <Select
            disabled={disabled}
            displayValue={self.displayValue}
            icon={icon}
            isOptionSelected={self.isOptionSelected}
            onSelect={self.handleSelect}
            skin={skin}
        >
            {children}
        </Select>
    );
}, {
    defaultProps: {
        disabled: false,
        skin: 'default',
    },
    methods,
    setup(self: SingleSelectSelf<any>) {
        self.isOptionSelected = (option) => {
            return option.props.value == self.props.value && !option.props.disabled;
        };

        self.handleSelect = (value) => {
            if (self.props.onChange) {
                self.props.onChange(value);
            }
        };
    },
    statics: {
        Action: Select.Action,
        Divider: Select.Divider,
        Option: Select.Option,
    },
});

export default SingleSelect;
