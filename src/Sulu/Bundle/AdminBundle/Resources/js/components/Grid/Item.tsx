import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import BaseItem from './BaseItem';
import itemStyles from './item.scss';
import type {BaseItemProps} from './types';
import type {ReactNode} from 'react';

type Props = BaseItemProps & {
    children?: ReactNode,
    className?: string,
};

export default extendable(function Item({children, className, ...others}: Props) {
    return (
        <BaseItem {...others} className={classNames(itemStyles.item, className)}>
            {children}
        </BaseItem>
    );
}, {
    defaultProps: {
        colSpan: 12,
        spaceAfter: 0,
        spaceBefore: 0,
    },
});
