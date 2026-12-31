import React from 'react';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import Cell from './Cell';
import tableStyles from './table.scss';

type Props = {
    disabled: boolean,
    icon: string,
    onClick: ((rowId: string | number, rowIndex: number) => void) | null | undefined,
    rowId: string | number,
    rowIndex: number,
};

interface ButtonCellSelf {
    handleClick: () => void,
    props: Props,
}

export default extendable(function ButtonCell({
    disabled,
    icon,
}: Props, self: ButtonCellSelf) {
    return (
        <Cell className={tableStyles.buttonCell}>
            <button disabled={disabled} onClick={self.handleClick} type="button">
                <Icon name={icon} />
            </button>
        </Cell>
    );
}, {
    defaultProps: {
        disabled: false,
    },
    setup(self) {
        self.handleClick = () => {
            const {rowIndex, onClick, rowId} = self.props;

            if (onClick) {
                onClick(rowId, rowIndex);
            }
        };
    },
});
