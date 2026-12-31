import React from 'react';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import Icon from '../../components/Icon';
import chipStyles from './chip.scss';
import type {ReactNode} from 'react';

type Props<T> = {
    children: ReactNode,
    disabled: boolean,
    onClick?: (value: T) => void,
    onDelete?: (value: T) => void,
    size: 'small' | 'medium',
    skin: 'primary' | 'secondary',
    value: T,
};

export default extendableGeneric(function Chip<T>(props: Props<T>, ...[self]: Array<any>) {
    const {children, disabled, onClick, onDelete, size, skin} = props;

    const chipClass = classNames(
        chipStyles.chip,
        chipStyles[skin],
        chipStyles[size],
        {
            [chipStyles.disabled]: disabled,
            [chipStyles.clickable]: !!onClick,
        }
    );

    return (
        <button className={chipClass} onClick={self.handleClick} type="button">
            {children}
            {!disabled && onDelete &&
                <Icon className={chipStyles.icon} name="su-times" onClick={self.handleDelete} />
            }
        </button>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        disabled: false,
        size: 'small',
        skin: 'secondary',
    },
    setup(self) {
        self.handleClick = () => {
            const {onClick, value} = self.props;

            if (onClick) {
                onClick(value);
            }
        };

        self.handleDelete = () => {
            const {onDelete, value} = self.props;

            if (onDelete) {
                onDelete(value);
            }
        };
    },
});
