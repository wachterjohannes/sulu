import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import itemStyles from './item.scss';

type Props = {
    disabled: boolean,
    icon: string,
    name: string,
    onChange?: (name: string, value: boolean) => void,
    title?: string,
    value: boolean,
};

interface ItemSelf {
    handleClick: () => void,
}

export default extendable(function Item({disabled, icon, name, title, value}: Props, self: ItemSelf) {
    const itemClass = classNames(
        itemStyles.item,
        {
            [itemStyles.selected]: value,
            [itemStyles.disabled]: disabled,
        }
    );

    return (
        <button
            className={itemClass}
            onClick={!disabled ? self.handleClick : undefined}
            title={title || name.charAt(0).toUpperCase() + name.slice(1)}
            type="button"
        >
            <Icon name={icon} />
        </button>
    );
}, {
    defaultProps: {
        disabled: false,
        value: false,
    },
    setup(self) {
        self.handleClick = () => {
            const {name, onChange, value} = self.props;

            onChange?.(name, !value);
        };
    },
});
