import React, {Fragment} from 'react';
import {extendable} from '../../compat/extendable';
import Checkbox from '../Checkbox';
import Icon from '../Icon';
import HeaderCell from './HeaderCell';
import tableStyles from './table.scss';
import type {ButtonConfig, SelectMode, Skin} from './types';
import type {ComponentProps, ReactElement, ReactNode} from 'react';

type Props = {
    allSelected: boolean,
    buttons?: Array<ButtonConfig>,
    children: ReactNode,
    /** @ignore */
    onAllSelectionChange?: (checked: boolean) => void,
    /** @ignore */
    selectInFirstCell: boolean,
    /** @ignore */
    selectMode?: SelectMode,
    skin: Skin,
};

interface HeaderSelf {
    createCheckboxCell: () => ReactElement,
    createEmptyCell: () => ReactElement,
    createFirstCell: (children?: any) => any,
    createHeader: (originalCells: ReactNode) => Array<ReactElement>,
    createHeaderButtonCells: () => Array<ReactElement<ComponentProps<typeof HeaderCell>>> | null | undefined,
    createHeaderCells: (headerCells: ReactNode) => Array<ReactElement>,
    handleAllSelectionChange: (checked: boolean) => void,
    isMultipleSelect: () => boolean,
    isSingleSelect: () => boolean,
    props: Props,
}

export default extendable(function Header({
    children,
}: Props, self: HeaderSelf) {
    const cells = self.createHeader(children);

    return (
        <thead className={tableStyles.header}>
            <tr>
                {cells}
            </tr>
        </thead>
    );
}, {
    defaultProps: {
        allSelected: false,
        selectInFirstCell: false,
        selectMode: 'none',
        skin: 'dark',
    },
    setup(self) {
        self.isMultipleSelect = () => {
            return self.props.selectMode === 'multiple';
        };

        self.isSingleSelect = () => {
            return self.props.selectMode === 'single';
        };

        self.createHeader = (originalCells: ReactNode) => {
            const {buttons, selectInFirstCell} = self.props;
            const prependCells: Array<ReactElement> = [];
            const cells = self.createHeaderCells(originalCells);

            if (buttons && buttons.length > 0) {
                const buttonCells = self.createHeaderButtonCells();

                if (buttonCells) {
                    prependCells.push(...buttonCells);
                }
            }

            if (!selectInFirstCell) {
                if (self.isMultipleSelect()) {
                    prependCells.push(self.createCheckboxCell());
                } else if (self.isSingleSelect()) {
                    prependCells.push(self.createEmptyCell());
                }
            }

            cells.unshift(...prependCells);

            return cells;
        };

        self.createHeaderCells = (headerCells: ReactNode) => {
            const originalCells = headerCells as ReactElement<ComponentProps<typeof HeaderCell>>[];

            return React.Children.map(originalCells, (headerCell, index) => {
                const key = `header-${index}`;
                const {props} = headerCell;
                let {children} = props;

                if (index === 0) {
                    children = self.createFirstCell(children);
                }

                return React.cloneElement(
                    headerCell,
                    {
                        ...props,
                        key,
                        children,
                    }
                );
            });
        };

        self.createFirstCell = (children?: any) => {
            const {allSelected, selectInFirstCell, onAllSelectionChange, skin} = self.props;

            if (!selectInFirstCell || !self.isMultipleSelect() || !onAllSelectionChange) {
                return children;
            }

            return (
                <Fragment>
                    <span className={tableStyles.cellSelect}>
                        <Checkbox
                            checked={allSelected}
                            onChange={self.handleAllSelectionChange}
                            skin={skin === 'dark' ? 'light' : 'dark'}
                        />
                    </span>
                    {children}
                </Fragment>
            );
        };

        self.createHeaderButtonCells = () => {
            const {buttons} = self.props;

            if (!buttons) {
                return null;
            }

            return buttons.map((button: ButtonConfig, index: number) => {
                const key = `header-button-${index}`;

                return (
                    <HeaderCell
                        className={tableStyles.headerButtonCell}
                        key={key}
                    >
                        <Icon name={button.icon} />
                    </HeaderCell>
                );
            });
        };

        self.createCheckboxCell = () => {
            const {skin} = self.props;

            return (
                <HeaderCell key="header-checkbox">
                    <Checkbox
                        checked={self.props.allSelected}
                        onChange={self.handleAllSelectionChange}
                        skin={skin === 'dark' ? 'light' : 'dark'}
                    />
                </HeaderCell>
            );
        };

        self.createEmptyCell = () => {
            const key = 'header-empty';

            return (
                <HeaderCell key={key} />
            );
        };

        self.handleAllSelectionChange = (checked: boolean) => {
            const {onAllSelectionChange} = self.props;
            if (onAllSelectionChange) {
                onAllSelectionChange(checked);
            }
        };
    },
});
