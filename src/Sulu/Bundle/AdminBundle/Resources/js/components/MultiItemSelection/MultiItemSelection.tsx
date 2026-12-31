import React from 'react';
import {SortableContainer, SortableElement} from 'react-sortable-hoc';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import Header from './Header';
import Item from './Item';
import multiItemSelectionStyles from './multiItemSelection.scss';
import type {Button, ItemProps} from './types';
import type {ComponentType, ReactElement, ReactNode} from 'react';
import type {SortableContainerProps, SortableElementProps} from 'react-sortable-hoc';

type Props<T, U extends string | number, V extends string | number, W> = {
    children?: ReactNode,
    disabled: boolean,
    label?: string,
    leftButton?: Button<U>,
    loading: boolean,
    onItemClick?: (itemId: T, value?: W | null | undefined) => void,
    onItemEdit?: (itemId: T) => void,
    onItemRemove?: (itemId: T) => void,
    onItemsSorted?: (oldIndex: number, newIndex: number) => void,
    rightButton?: Button<V>,
    sortable: boolean,
};

type ItemWrapperProps = {
    children: ReactNode,
    isDisabled: boolean,
};

// Cannot use `disabled`, because that doesn't get passed down by SortableElement hoc
const ItemWrapper = ({children, isDisabled: disabled}: ItemWrapperProps) => {
    const listElementClass = classNames(
        multiItemSelectionStyles.listElement,
        {
            [multiItemSelectionStyles.disabled]: disabled,
        }
    );

    return (
        <li className={listElementClass}>
            {children}
        </li>
    );
};

const SortableItemWrapper = SortableElement<ItemWrapperProps>(ItemWrapper);

type ListWrapperProps = {
    children?: ReactNode,
};

const ListWrapper = ({children}: ListWrapperProps) => (
    <ul className={multiItemSelectionStyles.list}>
        {children}
    </ul>
);

const SortableListWrapper = SortableContainer<ListWrapperProps>(ListWrapper);

interface MultiItemSelectionSelf {
    handleItemEdit: (itemId: any) => void,
    handleItemRemove: (itemId: any) => void,
    handleItemsSorted: (indexes: {newIndex: number, oldIndex: number}) => void,
}

export default extendableGeneric(function MultiItemSelection<T, U extends string | number, V extends string | number, W>({
    children,
    disabled,
    label,
    leftButton,
    loading,
    onItemClick,
    onItemEdit,
    onItemRemove,
    rightButton,
    sortable,
}: Props<T, U, V, W>, ...[self]: Array<MultiItemSelectionSelf>) {
    const ItemWrapperComponent: ComponentType<ItemWrapperProps & SortableElementProps> = sortable
        ? SortableItemWrapper
        : ItemWrapper;
    const ListWrapperComponent: ComponentType<ListWrapperProps & SortableContainerProps> = sortable
        ? SortableListWrapper
        : ListWrapper;

    const multiItemSelectionClass = classNames(
        multiItemSelectionStyles.multiItemSelectionClass,
        {
            [multiItemSelectionStyles.disabled]: disabled,
        }
    );

    return (
        <div className={multiItemSelectionClass}>
            <Header
                disabled={disabled}
                emptyList={!React.Children.count(children)}
                label={label}
                leftButton={leftButton ? {disabled, ...leftButton} : undefined}
                loading={loading}
                rightButton={rightButton ? {disabled, ...rightButton} : undefined}
            />
            <ListWrapperComponent
                axis="y"
                helperClass={multiItemSelectionStyles.dragging}
                lockAxis="y"
                onSortEnd={self.handleItemsSorted}
                useDragHandle={true}
            >
                {React.Children.map(children as ReactElement<ItemProps<T, W>>[], (item, index) => (
                    <ItemWrapperComponent index={index} isDisabled={disabled}>
                        {React.cloneElement(item, {
                            onClick: onItemClick || item.props.onClick,
                            onEdit: onItemEdit ? self.handleItemEdit : item.props.onEdit,
                            onRemove: onItemRemove ? self.handleItemRemove : item.props.onRemove,
                            sortable,
                        })}
                    </ItemWrapperComponent>
                ))}
            </ListWrapperComponent>
        </div>
    );
}, {
    defaultProps: {
        disabled: false,
        loading: false,
        sortable: true,
    },
    setup(self) {
        self.handleItemEdit = (itemId: any) => self.props.onItemEdit?.(itemId);

        self.handleItemRemove = (itemId: any) => self.props.onItemRemove?.(itemId);

        self.handleItemsSorted = ({newIndex, oldIndex}: {newIndex: number, oldIndex: number}) => {
            self.props.onItemsSorted?.(oldIndex, newIndex);
        };
    },
    statics: {Item},
});
