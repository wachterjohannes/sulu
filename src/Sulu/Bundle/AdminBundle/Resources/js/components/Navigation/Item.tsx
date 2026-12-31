import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import itemStyles from './item.scss';
import type {ReactElement, ReactNode} from 'react';

type Props = {
    active?: boolean,
    children?: ReactNode,
    expanded?: boolean,
    icon?: string,
    onClick?: (value: string) => void,
    title: string,
    value: string,
};

interface ItemSelf {
    handleClick: () => void,
}

export default extendable(function Item({active, children, expanded, icon, title}: Props, self: ItemSelf) {
    const itemClass = classNames(
        itemStyles.item,
        {
            [itemStyles.active]: active
                || (React.Children.toArray(children) as ReactElement<Props>[]).some((child) => child.props.active),
        }
    );

    return (
        <div className={itemClass}>
            <button className={itemStyles.title} onClick={self.handleClick} type="button">
                {icon && <Icon className={itemStyles.icon} name={icon} />}
                <span className={itemStyles.text}>{title}</span>
                {children &&
                    <Icon
                        className={itemStyles.childrenIndicator}
                        name={expanded ? 'su-angle-down' : 'su-angle-right'}
                    />
                }
            </button>

            {expanded && children &&
                <div>{children}</div>
            }
        </div>
    );
}, {
    setup(self) {
        self.handleClick = () => self.props.onClick?.(self.props.value);
    },
});
