import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Item from './Item';
import Section from './Section';
import gridStyles from './grid.scss';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    className?: string,
};

export default extendable(function Grid({children, className}: Props) {
    return (
        <div className={classNames(gridStyles.grid, className)}>
            {children}
        </div>
    );
}, {statics: {Item, Section}});
