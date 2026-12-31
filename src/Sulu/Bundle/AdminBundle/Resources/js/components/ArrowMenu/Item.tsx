import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import itemStyles from './item.scss';

type Props = {
    active: boolean,
    children: string,
    disabled: boolean,
    icon?: string,
    onClick?: (value?: any) => void,
    value: any,
};

export default extendable(function Item(props: Props, self) {
    const {
        children,
        active,
        icon,
        disabled,
    } = props;

    const itemClass = classNames(
        itemStyles.item,
        {
            [itemStyles.active]: active,
        }
    );

    return (
        <button
            className={itemClass}
            disabled={disabled}
            onClick={self.handleButtonClick}
            type="button"
        >
            <span className={itemStyles.icon}>
                {icon && active && <Icon className={itemStyles.icon} name={icon} />}
            </span>
            <span>
                {children}
            </span>
        </button>
    );
}, {
    defaultProps: {
        active: false,
        disabled: false,
    },
    setup(self) {
        self.handleButtonClick = () => {
            const {disabled, onClick, value} = self.props;

            if (disabled || !onClick) {
                return;
            }

            onClick(value);
        };
    },
});
