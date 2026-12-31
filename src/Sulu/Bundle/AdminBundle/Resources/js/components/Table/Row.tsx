import React, {Fragment} from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Checkbox from '../Checkbox';
import {Radio} from '../Radio';
import Icon from '../Icon/Icon';
import Loader from '../Loader/Loader';
import ButtonCell from './ButtonCell';
import Cell from './Cell';
import tableStyles from './table.scss';
import type {ButtonConfig, SelectMode} from './types';
import type {ComponentProps, ReactElement, ReactNode} from 'react';

type Props = {
    /** @ignore */
    buttons?: Array<ButtonConfig>,
    children: ReactNode,
    depth?: number,
    disabled: boolean,
    expanded: boolean,
    hasChildren: boolean,
    id?: string | number,
    isLoading: boolean,
    /** @ignore */
    onCollapse?: (rowId: string | number) => void,
    /** @ignore */
    onExpand?: (rowId: string | number) => void,
    /** @ignore */
    onSelectionChange?: (rowId: string | number, checked?: boolean) => void,
    rowIndex: number,
    selected: boolean,
    selectInFirstCell: boolean,
    /** @ignore */
    selectMode?: SelectMode,
};

interface RowSelf {
    cloneCells: (originalCells: ReactNode) => Array<ReactElement>,
    createButtonCells: () => Array<ReactElement<ComponentProps<typeof ButtonCell>>> | null | undefined,
    createCells: (cells: ReactNode) => Array<ReactNode>,
    createCheckboxCell: () => ReactElement,
    createFirstCell: (children?: any) => ReactElement,
    createRadioCell: () => ReactElement,
    createSelect: () => ReactElement | null | undefined,
    createToggler: () => ReactElement,
    getIdentifier: () => (string | number),
    handleCollapse: () => void,
    handleExpand: () => void,
    handleMultipleSelectionChange: (checked: boolean, rowId?: string | number) => void,
    handleSingleSelectionChange: (rowId?: string | number) => void,
    isMultipleSelect: () => boolean,
    isSingleSelect: () => boolean,
    props: Props,
}

export default extendable(function Row({
    children,
    disabled,
}: Props, self: RowSelf) {
    const listClass = classNames(
        tableStyles.row,
        {
            [tableStyles.disabled]: disabled,
        }
    );

    const cells = self.createCells(children);

    return (
        <tr className={listClass}>
            {cells}
        </tr>
    );
}, {
    defaultProps: {
        depth: 0,
        disabled: false,
        expanded: false,
        hasChildren: false,
        isLoading: false,
        rowIndex: 0,
        selected: false,
        selectInFirstCell: false,
    },
    setup(self) {
        self.getIdentifier = (): (string | number) => {
            const {id, rowIndex} = self.props;
            return id || rowIndex;
        };

        self.isMultipleSelect = () => {
            return self.props.selectMode === 'multiple';
        };

        self.isSingleSelect = () => {
            return self.props.selectMode === 'single';
        };

        self.createCells = (cells: ReactNode) => {
            const {buttons, selectInFirstCell} = self.props;
            const prependedCells: Array<ReactElement> = [];

            if (buttons && buttons.length > 0) {
                const createdItems = self.createButtonCells();

                if (createdItems) {
                    prependedCells.push(...createdItems);
                }
            }

            if (!selectInFirstCell) {
                const select = self.createSelect();

                if (select) {
                    prependedCells.push(
                        <Cell key="choice" width="shrink">
                            {select}
                        </Cell>
                    );
                }
            }

            const clonedCells = self.cloneCells(cells);

            return [prependedCells, ...clonedCells];
        };

        self.cloneCells = (originalCells: ReactNode) => {
            return React.Children.map(originalCells as ReactElement<ComponentProps<typeof Cell>>[], (cell, index) => {
                const key = `cell-${index}`;
                const {props} = cell;
                const firstCell = index === 0;
                const {depth} = self.props;
                let {children} = props;

                if (firstCell) {
                    children = self.createFirstCell(children);
                }

                return React.cloneElement(
                    cell,
                    {
                        ...props,
                        key,
                        children,
                        depth: firstCell && depth ? depth : undefined,
                    }
                );
            });
        };

        self.createFirstCell = (children?: any) => {
            const {hasChildren, selectInFirstCell, onSelectionChange} = self.props;

            return (
                <Fragment>
                    {selectInFirstCell && onSelectionChange &&
                        <div className={tableStyles.cellSelect}>
                            {self.createSelect()}
                        </div>
                    }
                    {hasChildren &&
                        self.createToggler()
                    }
                    {children}
                </Fragment>
            );
        };

        self.createSelect = () => {
            if (!self.props.onSelectionChange) {
                return null;
            }

            if (self.isSingleSelect()) {
                return self.createRadioCell();
            } else if (self.isMultipleSelect()) {
                return self.createCheckboxCell();
            }
        };

        self.createToggler = () => {
            const {isLoading, expanded} = self.props;

            return (
                <span
                    className={tableStyles.toggleIcon}
                >
                    {isLoading
                        ? <Loader size={10} />
                        : <Icon
                            name={expanded === true ? 'su-angle-down' : 'su-angle-right'}
                            onClick={expanded === false ? self.handleExpand : self.handleCollapse}
                        />
                    }
                </span>
            );
        };

        self.createRadioCell = () => {
            const {selected} = self.props;

            return (
                <Radio
                    checked={selected}
                    onChange={self.handleSingleSelectionChange}
                    skin="dark"
                    value={self.getIdentifier()}
                />
            );
        };

        self.createCheckboxCell = () => {
            const {selected} = self.props;

            return (
                <Checkbox
                    checked={selected}
                    onChange={self.handleMultipleSelectionChange}
                    skin="dark"
                    value={self.getIdentifier()}
                />
            );
        };

        self.createButtonCells = (): Array<ReactElement<ComponentProps<typeof ButtonCell>>> | null | undefined => {
            const {buttons, rowIndex} = self.props;

            if (!buttons) {
                return null;
            }

            return buttons.map((button: ButtonConfig, index) => {
                const key = `control-${rowIndex}-${index}`;
                const {disabled, icon, onClick} = button;

                return (
                    <ButtonCell
                        disabled={disabled}
                        icon={icon}
                        key={key}
                        onClick={onClick}
                        rowId={self.getIdentifier()}
                        rowIndex={rowIndex}
                    />
                );
            });
        };

        self.handleCollapse = () => {
            const {onCollapse} = self.props;
            if (onCollapse) {
                onCollapse(self.getIdentifier());
            }
        };

        self.handleExpand = () => {
            const {onExpand} = self.props;
            if (onExpand) {
                onExpand(self.getIdentifier());
            }
        };

        self.handleSingleSelectionChange = (rowId?: string | number) => {
            const {onSelectionChange} = self.props;
            if (onSelectionChange && rowId) {
                onSelectionChange(rowId);
            }
        };

        self.handleMultipleSelectionChange = (checked: boolean, rowId?: string | number) => {
            const {onSelectionChange} = self.props;
            if (onSelectionChange && rowId !== null && rowId !== undefined) {
                onSelectionChange(rowId, checked);
            }
        };
    },
});
