import React from 'react';
import {extendable} from '../../compat/extendable';
import itemStyles from './item.scss';

type Props = {
    children: string,
    onClick?: (value?: string | number) => void,
    value?: string | number,
};

export default extendable(function Item(props: Props, self) {
    const {
        onClick,
        children,
    } = props;

    return (
        <button
            className={itemStyles.item}
            disabled={!onClick}
            onClick={self.handleClick}
            type="button"
        >
            {children}
        </button>
    );
}, {
    setup(self) {
        self.handleClick = () => {
            const {
                value,
                onClick,
            } = self.props;

            if (onClick) {
                onClick(value);
            }
        };
    },
});
