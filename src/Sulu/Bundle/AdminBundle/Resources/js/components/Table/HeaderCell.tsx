import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import tableStyles from './table.scss';
import type {ReactElement, ReactNode} from 'react';
import type {SortOrder, Width} from './types';

const ASCENDING_ICON = 'su-angle-up';
const DESCENDING_ICON = 'su-angle-down';

type Props = {
    children?: ReactNode,
    className?: string,
    name?: string,
    /** Called when column was clicked */
    onClick?: (sortColumn: string, sortOrder: SortOrder) => void, // TODO extract order to own type file
    /** If set, an indicator will show up */
    sortOrder?: SortOrder | null | undefined,
    width?: Width,
};

interface HeaderCellSelf {
    getSortOrderIcon: () => ReactElement | null,
    handleOnClick: () => void,
    props: Props,
}

export default extendable(function HeaderCell({
    onClick,
    children,
    className,
    width,
}: Props, self: HeaderCellSelf) {
    const headerCellClass = classNames(
        className,
        tableStyles.headerCell,
        {
            [tableStyles.clickable]: !!onClick,
        },
        width && width !== 'auto' && tableStyles[width]
    );

    return (
        <th className={headerCellClass}>
            {!onClick &&
                <span>{children}</span>
            }
            {onClick &&
                <button
                    onClick={self.handleOnClick}
                    type="button"
                >
                    {children}
                    {self.getSortOrderIcon()}
                </button>
            }
        </th>
    );
}, {
    defaultProps: {
        width: 'auto',
    },
    setup(self) {
        self.getSortOrderIcon = () => {
            const {sortOrder} = self.props;

            switch (sortOrder) {
                case 'asc':
                    return (<Icon className={tableStyles.headerCellSortIcon} name={ASCENDING_ICON} />);
                case 'desc':
                    return (<Icon className={tableStyles.headerCellSortIcon} name={DESCENDING_ICON} />);
                default:
                    return null;
            }
        };

        self.handleOnClick = () => {
            const {name, onClick, sortOrder} = self.props;
            if (onClick && name) {
                onClick(name, sortOrder === 'asc' ? 'desc' : 'asc');
            }
        };
    },
});
