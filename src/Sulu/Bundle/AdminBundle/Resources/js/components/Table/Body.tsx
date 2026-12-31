import React from 'react';
import {extendableGeneric} from '../../compat/extendable';
import Row from './Row';
import type {ComponentProps, ReactElement, ReactNode} from 'react';
import type {ButtonConfig, SelectMode} from './types';

type RowElement = ReactElement<ComponentProps<typeof Row>>;

type Props<T extends number | string> = {
    /** @ignore */
    buttons?: Array<ButtonConfig>,
    children?: ReactNode,
    /** @ignore */
    onRowCollapse?: (rowId: T) => void,
    /** @ignore */
    onRowExpand?: (rowId: T) => void,
    /** @ignore */
    onRowSelectionChange?: (rowId: T, selected?: boolean) => void,
    /** @ignore */
    selectInFirstCell: boolean,
    /** @ignore */
    selectMode?: SelectMode,
};

interface BodySelf<T extends number | string = any> {
    cloneRows: (originalRows?: ReactNode | null | undefined) => Array<RowElement> | undefined,
    handleRowCollapse: (rowId: T) => void,
    handleRowExpand: (rowId: T) => void,
    handleRowSelectionChange: (rowId: T, selected?: boolean) => void,
    props: Props<T>,
}

export default extendableGeneric(function Body<T extends number | string>(
    {children}: Props<T>,
    ...[self]: Array<BodySelf<T>>
) {
    const rows = self.cloneRows(children);

    return (
        <tbody>
            {rows}
        </tbody>
    );
}, {
    defaultProps: {
        selectInFirstCell: false,
        selectMode: 'none',
    },
    setup(self: BodySelf<any>) {
        self.cloneRows = (originalRows?: ReactNode | null | undefined) => {
            if (!originalRows) {
                return undefined;
            }

            const {buttons, selectMode} = self.props;
            return React.Children.map(originalRows as RowElement[], (row, index) => React.cloneElement(
                row,
                {
                    buttons,
                    ...row.props,
                    key: `body-row-${index}`,
                    rowIndex: index,
                    selectMode,
                    selectInFirstCell: self.props.selectInFirstCell,
                    onSelectionChange: self.props.onRowSelectionChange ? self.handleRowSelectionChange : undefined,
                    onExpand: self.handleRowExpand,
                    onCollapse: self.handleRowCollapse,
                }
            ));
        };

        self.handleRowSelectionChange = (rowId, selected) => {
            const {onRowSelectionChange} = self.props;
            if (onRowSelectionChange) {
                onRowSelectionChange(rowId, selected);
            }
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
    },
});
