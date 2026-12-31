import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import baseItemStyles from './baseItem.scss';
import type {ReactNode} from 'react';
import type {BaseItemProps} from './types';

type Props = BaseItemProps & {
    children: ReactNode | null | undefined,
    className: string,
};

export default extendable(function BaseItem({children, className, colSpan, spaceAfter, spaceBefore}: Props) {
    const baseItemClass = classNames(
        className,
        baseItemStyles.colSpan,
        baseItemStyles['colSpan-' + colSpan],
        baseItemStyles['space-before-' + spaceBefore],
        baseItemStyles['space-after-' + spaceAfter]
    );

    return (
        <div className={baseItemClass}>
            {children}
        </div>
    );
});
