import React from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from '../../compat/extendable';
import ArrowMenu from '../../components/ArrowMenu';
import Button from '../../components/Button';
import FieldFilterItem from './FieldFilterItem';
import fieldFilterStyles from './fieldFilter.scss';
import type {Schema} from './types';

type Props = {
    fields: Schema,
    onChange: (arg0: {[key: string]: unknown}) => void,
    value: {[key: string]: unknown},
};

interface FieldFilterSelf {
    filterMenuOpen: boolean,
    filterChipOpen: string | null | undefined,
    readonly filteredFields: Array<string>,
    handleFilterMenuButtonClick: () => void,
    handleFilterMenuClose: () => void,
    openFilterItem: (column: string) => void,
    closeFilterItem: () => void,
    handleFilterMenuActionClick: (column: string) => void,
    handleFilterItemClick: (column: string) => void,
    handleFilterItemClose: () => void,
    handleFilterItemChange: (column: string, columnValue?: unknown) => void,
    handleFilterItemDelete: (column: string) => void,
}

const FieldFilter = extendable(function FieldFilter(props: Props, self: FieldFilterSelf) {
    const {fields, value} = props;

    return (
        <div className={fieldFilterStyles.fieldFilter}>
            {Object.keys(fields).length > 0 &&
                <ArrowMenu
                    anchorElement={
                        <div className={fieldFilterStyles.filterButton}>
                            <Button
                                icon="su-filter"
                                onClick={self.handleFilterMenuButtonClick}
                                showDropdownIcon={true}
                                skin="icon"
                            />
                        </div>
                    }
                    onClose={self.handleFilterMenuClose}
                    open={self.filterMenuOpen}
                >
                    <ArrowMenu.Section>
                        {Object.keys(fields).map((column) => (
                            <ArrowMenu.Action
                                disabled={self.filteredFields.includes(column)}
                                key={column}
                                onClick={self.handleFilterMenuActionClick}
                                value={column}
                            >
                                {fields[column].label}
                            </ArrowMenu.Action>
                        ))}
                    </ArrowMenu.Section>
                </ArrowMenu>
            }
            {self.filteredFields.map((column) => (
                <FieldFilterItem
                    column={column}
                    filterType={fields[column].filterType}
                    filterTypeParameters={fields[column].filterTypeParameters}
                    key={column}
                    label={fields[column].label}
                    onChange={self.handleFilterItemChange}
                    onClick={self.handleFilterItemClick}
                    onClose={self.handleFilterItemClose}
                    onDelete={self.handleFilterItemDelete}
                    open={self.filterChipOpen === column}
                    value={value[column]}
                />
            ))}
        </div>
    );
}, {
    setup(self) {
        self.handleFilterMenuButtonClick = action(() => {
            self.filterMenuOpen = true;
        });

        self.handleFilterMenuClose = action(() => {
            self.filterMenuOpen = false;
        });

        self.openFilterItem = action((column: string) => {
            self.filterChipOpen = column;
        });

        self.closeFilterItem = action(() => {
            self.filterChipOpen = undefined;
        });

        self.handleFilterMenuActionClick = (column: string) => {
            const {onChange, value} = self.props;

            onChange({...value, [column]: undefined});
            self.openFilterItem(column);
        };

        self.handleFilterItemClick = (column: string) => {
            self.openFilterItem(column);
        };

        self.handleFilterItemClose = () => {
            self.closeFilterItem();
        };

        self.handleFilterItemChange = (column: string, columnValue?: unknown) => {
            const {onChange, value} = self.props;
            onChange({...value, [column]: columnValue});
            self.closeFilterItem();
        };

        self.handleFilterItemDelete = action((column: string) => {
            const {onChange, value} = self.props;

            const {[column]: deletedFilter, ...newValue} = value;

            onChange(newValue);
        });
    },
    methods: {
        filterMenuOpen: false,
        filterChipOpen: undefined,

        get filteredFields(): Array<string> {
            return Object.keys(this.props.value);
        },
    },
});

decorate(FieldFilter, {
    filterMenuOpen: observable,
    filterChipOpen: observable,
    filteredFields: computed,
});

export default FieldFilter;
