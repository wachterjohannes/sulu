import React from 'react';
import {extendable} from '../../../compat/extendable';
import Pagination from '../../../components/Pagination';
import Table from '../../../components/Table';
import FlatStructureStrategy from '../structureStrategies/FlatStructureStrategy';
import DefaultLoadingStrategy from '../loadingStrategies/DefaultLoadingStrategy';
import {inherit} from './AbstractAdapter';
import AbstractTableAdapter from './AbstractTableAdapter';
import type {AbstractTableAdapterSelf} from './AbstractTableAdapter';
import type {ComponentProps, ReactElement} from 'react';
import type {ItemActionConfig, ListAdapterProps} from '../types';

interface TableAdapterSelf extends AbstractTableAdapterSelf {
    getButtons: (item?: Record<string, any> | null | undefined) => Array<ItemActionConfig>,
    renderRows(): Array<ReactElement<ComponentProps<typeof Table.Row>>>,
}

export default inherit(extendable(function TableAdapter(props: ListAdapterProps, self: TableAdapterSelf) {
    const {
        data,
        limit,
        loading,
        onAllSelectionChange,
        onItemSelectionChange,
        onLimitChange,
        onPageChange,
        paginated,
        adapterOptions: {
            show_header = true,
            skin = 'dark',
        } = {},
        page,
        pageCount,
    } = props;

    const table = (
        <Table
            buttons={self.getButtons()}
            onAllSelectionChange={onAllSelectionChange}
            onRowSelectionChange={onItemSelectionChange}
            selectMode={onItemSelectionChange ? 'multiple' : undefined}
            skin={(skin as any)}
        >
            {
                !show_header ? null
                    : <Table.Header>
                        {self.renderHeaderCells()}
                    </Table.Header>
            }
            <Table.Body>
                {self.renderRows()}
            </Table.Body>
        </Table>
    );

    if (!paginated || (page === 1 && data.length === 0)) {
        return table;
    }

    if (pageCount === undefined) {
        return table;
    }

    return (
        <Pagination
            currentLimit={limit}
            currentPage={page}
            loading={loading}
            onLimitChange={onLimitChange}
            onPageChange={onPageChange}
            totalPages={pageCount}
        >
            {table}
        </Pagination>
    );
}, {
    defaultProps: {
        data: [],
    },
    setup(self) {
        self.getButtons = (item?: Record<string, any> | null | undefined) => {
            const {
                itemActionsProvider,
                onItemClick,
            } = self.props;

            const {
                _permissions: {
                    edit: editPermission = true,
                    view: viewPermission = true,
                } = {},
            } = item || {};

            const buttons: Array<ItemActionConfig> = [];

            if (onItemClick) {
                buttons.push({
                    disabled: !viewPermission,
                    icon: editPermission ? 'su-pen' : 'su-eye',
                    onClick: onItemClick,
                });
            }

            if (itemActionsProvider) {
                buttons.push(...itemActionsProvider(item));
            }

            return buttons;
        };
    },
    methods: {
        renderRows(): Array<ReactElement<ComponentProps<typeof Table.Row>>> {
            const {data, disabledIds, selections} = this.props;

            return data.map((item) => {
                return (
                    <Table.Row
                        buttons={this.getButtons(item)}
                        disabled={disabledIds.includes(item.id)}
                        id={item.id}
                        key={item.id}
                        selected={selections.includes(item.id)}
                    >
                        {this.renderCells(item)}
                    </Table.Row>
                );
            });
        },
    },
    statics: {
        LoadingStrategy: DefaultLoadingStrategy,
        StructureStrategy: FlatStructureStrategy,
        icon: 'su-align-justify',
    },
}), AbstractTableAdapter);
