import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import collapsedTabListStyles from './collapsedTabList.scss';
import type {ReactNode} from 'react';
import type {Type} from './types';

type Props = {
    children: ReactNode,
    type?: Type,
};

export default extendable(function CollapsedTabList({children, type}: Props) {
    return (
        <ul className={classNames(collapsedTabListStyles.collapsedTabList, type && collapsedTabListStyles[type])}>
            {children}
        </ul>
    );
});
