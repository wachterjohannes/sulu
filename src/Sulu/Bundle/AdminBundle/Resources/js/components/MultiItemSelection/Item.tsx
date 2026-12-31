import React from 'react';
import {SortableHandle} from 'react-sortable-hoc';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import Icon from '../Icon';
import itemStyles from './item.scss';
import type {ComponentType, ReactNode} from 'react';
import type {ItemProps} from './types';

const DRAG_ICON = 'su-more';

type HandleProps = {
    children?: ReactNode,
    className?: string,
};

const Handle = ({children, className}: HandleProps) => (
    <span className={className}>{children}</span>
);

const SortableItemHandle = SortableHandle<HandleProps>(Handle);

interface ItemSelf {
    createDragHandle: () => ComponentType<HandleProps>,
    handleClick: () => void,
    handleEdit: () => void,
    handleRemove: () => void,
}

export default extendableGeneric(function Item<T, U>({
    allowRemoveWhileDisabled,
    children,
    disabled,
    index,
    onClick,
    onEdit,
    onRemove,
    sortable,
}: ItemProps<T, U>, ...[self]: Array<ItemSelf>) {
    const DragHandle = self.createDragHandle();

    const itemClass = classNames(
        itemStyles.item,
        {
            [itemStyles.disabled]: disabled,
        }
    );

    const itemContentClass = classNames(
        itemStyles.content,
        {
            [itemStyles.clickable]: onClick,
        }
    );

    const dragHandleClass = classNames(
        itemStyles.dragHandle,
        {
            [itemStyles.sortable]: sortable,
        }
    );

    return (
        <div className={itemClass}>
            <DragHandle className={dragHandleClass}>
                {sortable && <Icon name={DRAG_ICON} />}
                <span className={itemStyles.index}>{index}</span>
            </DragHandle>
            <div
                className={itemContentClass}
                onClick={onClick && self.handleClick}
                role={onClick && 'button'}
            >
                {children}
            </div>
            <div className={itemStyles.buttons}>
                {onEdit && !disabled &&
                    <button className={itemStyles.button} onClick={self.handleEdit} type="button">
                        <Icon name="su-pen" />
                    </button>
                }
                {onRemove && (!disabled || allowRemoveWhileDisabled) &&
                    <button className={itemStyles.button} onClick={self.handleRemove} type="button">
                        <Icon name="su-trash-alt" />
                    </button>
                }
            </div>
        </div>
    );
}, {
    defaultProps: {
        allowRemoveWhileDisabled: false,
        disabled: false,
        sortable: true,
    },
    setup(self) {
        self.handleEdit = () => self.props.onEdit?.(self.props.id);

        self.handleRemove = () => self.props.onRemove?.(self.props.id);

        self.handleClick = () => self.props.onClick?.(self.props.id, self.props.value);
    },
    methods: {
        createDragHandle() {
            return this.props.sortable ? SortableItemHandle : Handle;
        },
    },
});
