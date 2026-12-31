import React, {useRef} from 'react';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import useSortable from '../BlockCollection/useSortable';
import Header from './Header';
import Item from './Item';
import itemStyles from './item.scss';
import multiItemSelectionStyles from './multiItemSelection.scss';
import type {Button, ItemProps} from './types';
import type {ReactElement, ReactNode, RefObject} from 'react';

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
    disabled: boolean,
};

const ItemWrapper = ({children, disabled}: ItemWrapperProps) => {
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

type ListWrapperProps = {
    children?: ReactNode,
    listRef?: RefObject<HTMLUListElement | null>,
    onSortEnd: (indexes: {newIndex: number, oldIndex: number}) => void,
};

const ListWrapper = ({children, listRef}: ListWrapperProps) => (
    <ul className={multiItemSelectionStyles.list} ref={listRef}>
        {children}
    </ul>
);

const SortableListWrapper = (props: ListWrapperProps) => {
    const listRef = useRef<HTMLUListElement>(null);

    useSortable(listRef, {
        handle: `[class~="${itemStyles.dragHandle}"]`,
        helperClass: multiItemSelectionStyles.dragging,
        onSortEnd: props.onSortEnd,
    });

    return <ListWrapper {...props} listRef={listRef} />;
};

interface MultiItemSelectionSelf {
    handleItemEdit: (itemId: any) => void,
    handleItemRemove: (itemId: any) => void,
    handleItemsSorted: (indexes: {newIndex: number, oldIndex: number}) => void,
}

export default extendableGeneric(function MultiItemSelection<
    T,
    U extends string | number,
    V extends string | number,
    W,
>({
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
    const ListWrapperComponent = sortable ? SortableListWrapper : ListWrapper;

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
            <ListWrapperComponent onSortEnd={self.handleItemsSorted}>
                {React.Children.map(children as ReactElement<ItemProps<T, W>>[], (item) => (
                    <ItemWrapper disabled={disabled}>
                        {React.cloneElement(item, {
                            onClick: onItemClick || item.props.onClick,
                            onEdit: onItemEdit ? self.handleItemEdit : item.props.onEdit,
                            onRemove: onItemRemove ? self.handleItemRemove : item.props.onRemove,
                            sortable,
                        })}
                    </ItemWrapper>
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
