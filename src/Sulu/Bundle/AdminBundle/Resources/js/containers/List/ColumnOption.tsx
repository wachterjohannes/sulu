import React from 'react';
import classNames from 'classnames';
import {SortableHandle} from 'react-sortable-hoc';
import {extendable} from '../../compat/extendable';
import Icon from '../../components/Icon';
import columnOptionsStyles from './columnOptions.scss';

const DRAG_ICON = 'su-more';

export type Props = {
    label: string,
    onChange: (visibility: 'yes' | 'no', schemaKey: string) => void,
    schemaKey: string,
    visibility: 'always' | 'yes' | 'no',
};

const DragHandle = SortableHandle(() => {
    return (
        <span className={columnOptionsStyles.dragHandle}>
            <Icon name={DRAG_ICON} />
        </span>
    );
});

interface ColumnOptionSelf {
    handleIconClick: () => void,
}

export default extendable(function ColumnOption(props: Props, self: ColumnOptionSelf) {
    const {
        label,
        visibility,
    } = props;

    const className = classNames(
        columnOptionsStyles.columnOption,
        {
            [columnOptionsStyles.columnOptionDisabled]: visibility === 'no',
        }
    );

    return (
        <div className={className}>
            <DragHandle />
            <span className={columnOptionsStyles.label}>{label}</span>
            {visibility !== 'always' &&
                <Icon className={columnOptionsStyles.icon} name="su-eye" onClick={self.handleIconClick} />
            }
        </div>
    );
}, {
    setup(self) {
        self.handleIconClick = () => {
            const {
                onChange,
                schemaKey,
                visibility,
            } = self.props;

            onChange(visibility === 'yes' ? 'no' : 'yes', schemaKey);
        };
    },
});
