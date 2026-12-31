import React from 'react';
import {action, decorate, observable} from 'mobx';
import {arrayMove, SortableContainer, SortableElement} from 'react-sortable-hoc';
import {extendable} from '../../compat/extendable';
import Overlay from '../../components/Overlay';
import {translate} from '../../utils';
import ColumnOptionComponent from './ColumnOption';
import columnOptionsStyles from './columnOptions.scss';
import type {Props as ColumnOptionProps} from './ColumnOption';
import type {ReactNode} from 'react';
import type {Schema, SchemaEntry} from './types';

type Props = {
    onClose: () => void,
    onConfirm: (schema: Schema) => void,
    open: boolean,
    schema: Schema,
};

type ColumnOption = {
    schemaEntry: SchemaEntry,
    schemaKey: string,
};

const SortableItem = SortableElement<ColumnOptionProps>(ColumnOptionComponent);

const SortableList = SortableContainer<{children: ReactNode, className: string}>(({children, className}) => {
    return (
        <div className={className}>
            {children}
        </div>
    );
});

interface ColumnOptionsOverlaySelf {
    columnOptions: Array<ColumnOption>,
    handleConfirm: () => void,
    handleColumnOptionChange: (visibility: 'yes' | 'no', schemaKey: string) => void,
    setColumnOptions: (schema: Schema) => void,
    handleItemsSortEnd: (options: {newIndex: number, oldIndex: number}) => void,
}

const ColumnOptionsOverlay = extendable(function ColumnOptionsOverlay(props: Props, self: ColumnOptionsOverlaySelf) {
    const {
        onClose,
        open,
    } = props;

    return (
        <Overlay
            confirmText={translate('sulu_admin.confirm')}
            onClose={onClose}
            onConfirm={self.handleConfirm}
            open={open}
            size="small"
            title={translate('sulu_admin.column_options')}
        >
            <SortableList
                axis="y"
                className={columnOptionsStyles.overlay}
                helperClass={columnOptionsStyles.dragging}
                lockAxis="y"
                lockToContainerEdges={true}
                onSortEnd={self.handleItemsSortEnd}
                useDragHandle={true}
            >
                {self.columnOptions.map((columnOption, index) => {
                    if (columnOption.schemaEntry.visibility === 'never') {
                        return null;
                    }

                    return (
                        <SortableItem
                            index={index}
                            key={index}
                            label={columnOption.schemaEntry.label}
                            onChange={self.handleColumnOptionChange}
                            schemaKey={columnOption.schemaKey}
                            visibility={columnOption.schemaEntry.visibility}
                        />
                    );
                })}
            </SortableList>
        </Overlay>
    );
}, {
    setup(self) {
        self.handleConfirm = () => {
            const newSchema = {};
            for (const columnOption of self.columnOptions) {
                newSchema[columnOption.schemaKey] = columnOption.schemaEntry;
            }

            self.props.onConfirm(newSchema);
        };

        self.handleColumnOptionChange = action((visibility: 'yes' | 'no', schemaKey: string) => {
            for (const columnOption of self.columnOptions) {
                if (columnOption.schemaKey === schemaKey) {
                    columnOption.schemaEntry.visibility = visibility;

                    return;
                }
            }
        });

        self.setColumnOptions = action((schema: Schema) => {
            const columnOptions: Array<ColumnOption> = [];
            Object.keys(schema).map((schemaKey) => {
                const schemaEntry = {...schema[schemaKey]};
                columnOptions.push({
                    schemaKey,
                    schemaEntry,
                });
            });

            self.columnOptions = columnOptions;
        });

        self.handleItemsSortEnd = action(({newIndex, oldIndex}: {newIndex: number, oldIndex: number}) => {
            self.columnOptions = arrayMove(self.columnOptions, oldIndex, newIndex);
        });
    },
    methods: {
        columnOptions: [],

        componentDidUpdate(prevProps: Props) {
            const schema = this.props.schema;
            if (prevProps.schema !== schema) {
                this.setColumnOptions(schema);
            }
        },

        componentDidMount() {
            this.setColumnOptions(this.props.schema);
        },
    },
});

decorate(ColumnOptionsOverlay, {
    columnOptions: observable,
    componentDidMount: action,
    componentDidUpdate: action,
});

export default ColumnOptionsOverlay;
