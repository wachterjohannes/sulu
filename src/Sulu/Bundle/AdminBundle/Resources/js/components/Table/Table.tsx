import React from 'react';
import classNames from 'classnames';
import {extendableGeneric} from '../../compat/extendable';
import Icon from '../Icon';
import Header from './Header';
import Body from './Body';
import Row from './Row';
import Cell from './Cell';
import HeaderCell from './HeaderCell';
import tableStyles from './table.scss';
import type {ButtonConfig, SelectMode, Skin} from './types';
import type {ComponentProps, ReactElement, ReactNode} from 'react';

const PLACEHOLDER_ICON = 'su-battery-low';

type Props<T extends string | number> = {
    buttons: Array<ButtonConfig>,
    children: ReactNode,
    onAllSelectionChange?: ((checked: boolean) => void) | null | undefined,
    onRowCollapse?: (rowId: T) => void,
    onRowExpand?: (rowId: T) => void,
    onRowSelectionChange?: ((rowId: T, selected?: boolean) => void) | null | undefined,
    placeholderText?: string,
    selectInFirstCell?: boolean,
    selectMode?: SelectMode,
    skin: Skin,
};

type BodyElement = ReactElement<ComponentProps<typeof Body>>;
type HeaderElement = ReactElement<ComponentProps<typeof Header>>;

interface TableSelf<T extends string | number = any> {
    checkAllRowsSelected: (body: BodyElement) => boolean,
    cloneBody: (originalBody?: BodyElement) => BodyElement | null,
    cloneHeader: (originalHeader: HeaderElement | undefined, allSelected: boolean) => HeaderElement | null,
    createTablePlaceholderArea: () => ReactElement,
    handleAllSelectionChange: (checked: boolean) => void,
    handleRowCollapse: (rowId: T) => void,
    handleRowExpand: (rowId: T) => void,
    handleRowSelectionChange: (rowId: T, selected?: boolean) => void,
    props: Props<T>,
}

export default extendableGeneric(function Table<T extends string | number>(
    {buttons, children, skin}: Props<T>,
    ...[self]: Array<TableSelf<T>>
) {
    let body: BodyElement | undefined;
    let header: HeaderElement | undefined;

    React.Children
        .forEach(children as ReactElement<any>[], (child) => {
            if (!child) {
                return;
            }

            switch (child.type) {
                case Header:
                    header = child;
                    break;
                case Body:
                    body = child;
                    break;
                default:
                    throw new Error(
                        'The Table component only accepts the following children types: ' +
                        [Header.displayName, Body.displayName].join(', ')
                    );
            }
        });

    const clonedBody = self.cloneBody(body);
    const emptyBody = (clonedBody && React.Children.count(clonedBody.props.children) === 0);
    const allRowsSelected = (clonedBody && !emptyBody) ? self.checkAllRowsSelected(clonedBody) : false;
    const clonedHeader = self.cloneHeader(header, allRowsSelected);

    const tableClass = classNames(
        tableStyles.tableContainer,
        tableStyles[skin],
        {
            [tableStyles.hasButtons]: buttons.length > 0,
        }
    );
    return (
        <div className={tableClass}>
            <table className={tableStyles.table}>
                {clonedHeader}
                {clonedBody}
            </table>
            {emptyBody &&
                self.createTablePlaceholderArea()
            }
        </div>
    );
}, {
    defaultProps: {
        buttons: [],
        selectMode: 'none',
        skin: 'dark',
    },
    setup(self: TableSelf<any>) {
        self.cloneHeader = (originalHeader, allSelected) => {
            if (!originalHeader) {
                return null;
            }

            const {buttons, onAllSelectionChange, selectMode, selectInFirstCell, skin} = self.props;

            return React.cloneElement(
                originalHeader,
                {
                    allSelected,
                    buttons: [...buttons, ...(originalHeader.props.buttons || [])],
                    onAllSelectionChange: onAllSelectionChange ? self.handleAllSelectionChange : undefined,
                    selectMode,
                    selectInFirstCell,
                    skin,
                }
            );
        };

        self.cloneBody = (originalBody) => {
            if (!originalBody) {
                return null;
            }

            return React.cloneElement(
                originalBody,
                {
                    buttons: self.props.buttons,
                    selectMode: self.props.selectMode,
                    selectInFirstCell: self.props.selectInFirstCell,
                    onRowSelectionChange: self.props.onRowSelectionChange ? self.handleRowSelectionChange : undefined,
                    onRowExpand: self.handleRowExpand,
                    onRowCollapse: self.handleRowCollapse,
                }
            );
        };

        self.checkAllRowsSelected = (body: BodyElement) => {
            const rows = body.props.children as ReactElement<ComponentProps<typeof Row>>[];

            if (!rows) {
                return false;
            }

            let allRowsSelected = true;
            React.Children.forEach(rows, (row) => {
                if ((row.props.selected || row.props.disabled) === false) {
                    allRowsSelected = false;
                }
            });

            return allRowsSelected;
        };

        self.createTablePlaceholderArea = () => {
            const {placeholderText} = self.props;

            return (
                <div className={tableStyles.tablePlaceholderArea}>
                    <Icon className={tableStyles.tablePlaceholderIcon} name={PLACEHOLDER_ICON} />
                    {placeholderText &&
                        <div className={tableStyles.tablePlaceholderText}>
                            {placeholderText}
                        </div>
                    }
                </div>
            );
        };

        self.handleRowExpand = (rowId) => {
            const {onRowExpand} = self.props;
            if (onRowExpand) {
                onRowExpand(rowId);
            }
        };

        self.handleRowCollapse = (rowId) => {
            const {onRowCollapse} = self.props;
            if (onRowCollapse) {
                onRowCollapse(rowId);
            }
        };

        self.handleAllSelectionChange = (checked: boolean) => {
            const {onAllSelectionChange} = self.props;
            if (onAllSelectionChange) {
                onAllSelectionChange(checked);
            }
        };

        self.handleRowSelectionChange = (rowId, selected) => {
            const {onRowSelectionChange} = self.props;
            if (onRowSelectionChange) {
                onRowSelectionChange(rowId, selected);
            }
        };
    },
    statics: {
        Body,
        Cell,
        Header,
        HeaderCell,
        Row,
    },
});
