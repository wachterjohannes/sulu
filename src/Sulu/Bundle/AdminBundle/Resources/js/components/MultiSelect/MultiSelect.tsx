import React from 'react';
import {extendableGeneric} from '../../compat/extendable';
import Select from '../Select';
import {translate} from '../../utils/Translator';
import type {ReactElement} from 'react';
import type {SelectProps} from '../Select';

type Props<T extends string | number> = Omit<
    SelectProps<T>,
    'allSelectedText' | 'noneSelectedText' | 'onChange' | 'onClose' | 'values'
> & {
    allSelectedText?: string,
    noneSelectedText?: string,
    onChange: (values: Array<T>) => void,
    onClose?: () => void,
    values: Array<T>,
};

interface MultiSelectSelf {
    readonly displayValue: string,
    handleSelect: (value: any) => void,
    isOptionSelected: (option: ReactElement<any>) => boolean,
}

export default extendableGeneric(function MultiSelect<T extends string | number>(
    {children, disabled, icon, onClose, skin}: Props<T>,
    ...[self]: Array<MultiSelectSelf>
) {
    return (
        <Select
            closeOnSelect={false}
            disabled={disabled}
            displayValue={self.displayValue}
            icon={icon}
            isOptionSelected={self.isOptionSelected}
            onClose={onClose}
            onSelect={self.handleSelect}
            selectedVisualization="checkbox"
            skin={skin}
        >
            {children}
        </Select>
    );
}, {
    defaultProps: {
        disabled: false,
        skin: 'default',
        values: [],
    },
    setup(self) {
        self.isOptionSelected = (option: ReactElement<any>) => self.props.values.includes(option.props.value);

        self.handleSelect = (value: any) => {
            const newValues = [...self.props.values];
            const index = newValues.indexOf(value);

            if (index === -1) {
                newValues.push(value);
            } else {
                newValues.splice(index, 1);
            }

            self.props.onChange(newValues);
        };
    },
    methods: {
        get displayValue(): string {
            const {allSelectedText, children, noneSelectedText} = this.props;
            const options = (React.Children.toArray(children) as ReactElement<any>[])
                .filter((child) => child.type === Select.Option);
            const selectedValues = options
                .filter((option) => this.isOptionSelected(option))
                .map((option) => option.props.children.toString());

            if (selectedValues.length === 0) {
                return noneSelectedText || translate('sulu_admin.none_selected');
            }

            if (selectedValues.length === options.length) {
                return allSelectedText || translate('sulu_admin.all_selected');
            }

            return selectedValues.join(', ');
        },
    },
    statics: {Action: Select.Action, Divider: Select.Divider, Option: Select.Option},
});
