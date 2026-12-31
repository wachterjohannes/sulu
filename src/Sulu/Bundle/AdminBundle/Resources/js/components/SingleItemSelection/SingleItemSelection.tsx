import React from 'react';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import Icon from '../Icon';
import Loader from '../Loader/Loader';
import singleItemSelectionStyles from './singleItemSelection.scss';
import Button from './Button';
import type {ReactNode} from 'react';
import type {Button as ButtonConfig, ItemButton} from './types';

type Props<T, U> = {
    allowRemoveWhileItemDisabled: boolean,
    buttons: Array<ItemButton>,
    children?: ReactNode,
    className?: string,
    disabled: boolean,
    emptyText?: string,
    id?: T,
    itemDisabled: boolean,
    leftButton: ButtonConfig<any>,
    loading: boolean,
    onItemClick?: (itemId: T, value?: U | null | undefined) => void,
    onRemove?: () => void,
    rightButton?: ButtonConfig<any>,
    valid: boolean,
    value?: U,
};

interface SingleItemSelectionSelf<T extends string | null | undefined | number = any, U = any> {
    handleItemClick: () => void,
    props: Props<T, U>,
}

export default extendableGeneric(function SingleItemSelection<T extends string | null | undefined | number, U>({
    allowRemoveWhileItemDisabled,
    buttons,
    children,
    className,
    disabled,
    itemDisabled,
    emptyText,
    leftButton,
    loading,
    onItemClick,
    onRemove,
    rightButton,
    valid,
}: Props<T, U>, ...[self]: Array<SingleItemSelectionSelf<T, U>>) {
    const singleItemSelectionClass = classNames(
        singleItemSelectionStyles.singleItemSelection,
        className,
        {
            [singleItemSelectionStyles.error]: !valid,
            [singleItemSelectionStyles.disabled]: disabled || itemDisabled,
        }
    );

    const itemClass = classNames(
        singleItemSelectionStyles.item,
        {
            [singleItemSelectionStyles.clickable]: !!onItemClick,
        }
    );

    return (
        <div className={singleItemSelectionClass}>
            <Button
                {...leftButton}
                disabled={disabled || itemDisabled}
                location="left"
            />
            <div className={singleItemSelectionStyles.itemContainer}>
                <div className={itemClass} onClick={self.handleItemClick} role="button">
                    {children
                        ? children
                        : <div className={singleItemSelectionStyles.empty}>
                            {loading ? '…' : emptyText}
                        </div>
                    }
                </div>
                {!loading && !disabled && !itemDisabled && buttons.map(
                    ({disabled: buttonDisabled, icon, onClick}, index) => (
                        <button
                            className={singleItemSelectionStyles.itemButton}
                            disabled={buttonDisabled}
                            key={index}
                            onClick={onClick}
                            type="button"
                        >
                            <Icon name={icon} />
                        </button>
                    )
                )}
                {onRemove && !loading && !disabled && (!itemDisabled || allowRemoveWhileItemDisabled) &&
                    <button
                        className={singleItemSelectionStyles.removeButton}
                        onClick={onRemove}
                        type="button"
                    >
                        <Icon name="su-trash-alt" />
                    </button>
                }
                {loading &&
                    <Loader className={singleItemSelectionStyles.loader} size={14} />
                }
            </div>
            {rightButton &&
                <Button
                    {...rightButton}
                    disabled={disabled || itemDisabled}
                    location="right"
                />
            }
        </div>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        allowRemoveWhileItemDisabled: false,
        buttons: [],
        disabled: false,
        itemDisabled: false,
        loading: false,
        valid: true,
    },
    setup(self: SingleItemSelectionSelf<any, any>) {
        self.handleItemClick = () => {
            const {id, onItemClick, value} = self.props;

            if (onItemClick && id) {
                onItemClick(id, value);
            }
        };
    },
});
