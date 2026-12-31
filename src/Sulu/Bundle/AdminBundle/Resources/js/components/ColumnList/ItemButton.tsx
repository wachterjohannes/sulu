import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import itemStyles from './item.scss';

type Props = {
    icon: string,
    id: string | number,
    onClick: (id: string | number) => void,
    visible: boolean,
};

export default extendable(function ItemButton(props: Props, self) {
    const {
        icon,
        visible,
    } = props;

    const iconClass = classNames({
        [itemStyles.button]: true,
        [itemStyles.visible]: visible,
    });

    return (
        <Icon className={iconClass} name={icon} onClick={self.handleClick} />
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        visible: true,
    },
    setup(self) {
        self.handleClick = () => {
            const {id, onClick} = self.props;

            if (!onClick) {
                return;
            }

            onClick(id);
        };
    },
});
