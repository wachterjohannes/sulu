import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import tableStyles from './table.scss';
import type {ReactNode} from 'react';
import type {Width} from './types';

type Props = {
    children?: ReactNode,
    className?: string,
    colSpan?: number,
    depth?: number,
    width?: Width,
};

const DEPTH_PADDING = 25;

export default extendable(function Cell({children, className, colSpan, depth, width}: Props) {
    const cellClass = classNames(
        className,
        tableStyles.cell,
        width && width !== 'auto' && tableStyles[width]
    );

    return (
        <td
            className={cellClass}
            colSpan={colSpan}
        >
            <div
                className={tableStyles.cellContent}
                style={depth ? {paddingLeft: (depth * DEPTH_PADDING) + 'px'} : undefined}
            >
                {children}
            </div>
        </td>
    );
}, {
    defaultProps: {
        width: 'auto',
    },
});
