import React from 'react';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import actionPopoverItemStyles from './actionPopoverItem.scss';

type Props = {
    icon: string,
    index: number,
    label: string,
    onClick: (index: number) => void,
};

export default extendable(function ActionPopoverItem(props: Props, self) {
    const {
        icon,
        index,
        label,
    } = props;

    return (
        <li key={index}>
            <button
                className={actionPopoverItemStyles.action}
                onClick={self.handleClick}
                type="button"
            >
                <Icon
                    className={actionPopoverItemStyles.icon}
                    name={icon}
                />
                {label}
            </button>
        </li>

    );
}, {
    setup(self) {
        self.handleClick = () => {
            const {index, onClick} = self.props;

            onClick(index);
        };
    },
});
