import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import BaseItem from './BaseItem';
import sectionStyles from './section.scss';
import type {BaseItemProps} from './types';
import type {ReactNode} from 'react';

type Props = BaseItemProps & {
    children: ReactNode,
    className?: string,
};

export default extendable(function Section({children, className, ...others}: Props) {
    return (
        <BaseItem {...others} className={classNames(sectionStyles.section, className)}>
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
