import React from 'react';
import {computed, decorate} from 'mobx';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils/index';
import Item from './Item';
import rowStyles from './row.scss';
import type {ComponentProps, ReactElement, ReactNode} from 'react';
import type {MatrixRowValue} from './types';

type Props = {
    children: ReactNode,
    disabled: boolean,
    name: string,
    onChange?: (name: string, value: MatrixRowValue) => void,
    title?: string,
    values: MatrixRowValue,
};

type ItemElement = ReactElement<ComponentProps<typeof Item>>;

interface RowSelf {
    readonly allItemsDeactivated: boolean,
    cloneItems: (originalItems: ReactNode) => ReactNode,
    handleAllButtonClick: () => void,
    handleChange: (itemName: string, value: boolean) => void,
    renderAllButton: () => ReactNode,
}

const Row = extendable(function Row({children, disabled, name, title}: Props, self: RowSelf) {
    return (
        <tr className={rowStyles.row}>
            <td className={rowStyles.name}>{title || name}</td>
            <td className={rowStyles.items}>
                {self.cloneItems(children)}
                {!disabled && self.renderAllButton()}
            </td>
        </tr>
    );
}, {
    defaultProps: {
        disabled: false,
        values: {},
    },
    setup(self) {
        self.handleChange = (itemName, value) => {
            const {name, onChange, values} = self.props;

            onChange?.(name, {...values, [itemName]: value});
        };

        self.handleAllButtonClick = () => {
            const {children, name, onChange} = self.props;

            const newValues: MatrixRowValue = {};
            React.Children.forEach(children as ItemElement[], (item) => {
                newValues[item.props.name] = self.allItemsDeactivated;
            });

            onChange?.(name, newValues);
        };
    },
    methods: {
        get allItemsDeactivated(): boolean {
            const {values} = this.props;

            return !Object.keys(values).some((name) => values[name] === true);
        },

        cloneItems(originalItems: ReactNode) {
            const {disabled, values} = this.props;

            return React.Children.map(originalItems as ItemElement[], (item, index) => React.cloneElement(item, {
                disabled,
                key: `matrix-item-${index}`,
                onChange: this.handleChange,
                value: values[item.props.name],
            }));
        },

        renderAllButton() {
            return (
                <button className={rowStyles.rowButton} onClick={this.handleAllButtonClick} type="button">
                    {translate(this.allItemsDeactivated ? 'sulu_admin.activate_all' : 'sulu_admin.deactivate_all')}
                </button>
            );
        },
    },
});

decorate(Row, {
    allItemsDeactivated: computed,
});

export default Row;
