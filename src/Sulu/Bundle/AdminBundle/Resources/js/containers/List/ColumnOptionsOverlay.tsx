import React, {useRef} from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Overlay from '../../components/Overlay';
import useSortable from '../../components/BlockCollection/useSortable';
import {arrayMove, translate} from '../../utils';
import ColumnOptionComponent from './ColumnOption';
import columnOptionsStyles from './columnOptions.scss';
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

type SortableListProps = {
    children: ReactNode,
    /** The index of each child in the list which is sorted. */
    indexes: Array<number>,
    onSortEnd: (options: {newIndex: number, oldIndex: number}) => void,
};

const SortableList = ({children, indexes, onSortEnd}: SortableListProps) => {
    const listRef = useRef<HTMLDivElement>(null);

    useSortable(listRef, {
        handle: `[class~="${columnOptionsStyles.dragHandle}"]`,
        helperClass: columnOptionsStyles.dragging,
        lockToContainerEdges: true,
        onSortEnd: ({newIndex, oldIndex}) => onSortEnd({newIndex: indexes[newIndex], oldIndex: indexes[oldIndex]}),
    });

    return (
        <div className={columnOptionsStyles.overlay} ref={listRef}>
            {children}
        </div>
    );
};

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

    const visibleIndexes = self.columnOptions
        .map((columnOption, index) => columnOption.schemaEntry.visibility === 'never' ? -1 : index)
        .filter((index) => index !== -1);

    return (
        <Overlay
            confirmText={translate('sulu_admin.confirm')}
            onClose={onClose}
            onConfirm={self.handleConfirm}
            open={open}
            size="small"
            title={translate('sulu_admin.column_options')}
        >
            <SortableList indexes={visibleIndexes} onSortEnd={self.handleItemsSortEnd}>
                {self.columnOptions.map(({schemaEntry, schemaKey}, index) => schemaEntry.visibility !== 'never' && (
                    <ColumnOptionComponent
                        key={index}
                        label={schemaEntry.label}
                        onChange={self.handleColumnOptionChange}
                        schemaKey={schemaKey}
                        visibility={schemaEntry.visibility}
                    />
                ))}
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
