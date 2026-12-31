import {action} from 'mobx';
import React from 'react';
import {extendable} from '../../../compat/extendable';
import Table from '../../../components/Table';
import Loader from '../../../components/Loader';
import TreeStructureStrategy from '../structureStrategies/TreeStructureStrategy';
import DefaultLoadingStrategy from '../loadingStrategies/DefaultLoadingStrategy';
import Pagination from '../../../components/Pagination';
import {inherit} from './AbstractAdapter';
import AbstractTableAdapter from './AbstractTableAdapter';
import type {ComponentProps, ReactElement} from 'react';
import type {AbstractTableAdapterSelf} from './AbstractTableAdapter';
import type {ItemActionConfig, ListAdapterProps} from '../types';

interface TreeTableAdapterSelf extends AbstractTableAdapterSelf {
    handleRowCollapse: (rowId: string | number) => void,
    handleRowExpand: (rowId: string | number) => void,
    getButtons: (item?: Record<string, any> | null | undefined) => Array<ItemActionConfig>,
    renderRows(items: Array<any>, depth?: number): Array<ReactElement<ComponentProps<typeof Table.Row>>>,
    handlePageChange: (page: number) => void,
}

export default inherit(extendable(function TreeTableAdapter(props: ListAdapterProps, self: TreeTableAdapterSelf) {
    const {
        active,
        data,
        limit,
        loading,
        onAllSelectionChange,
        onItemSelectionChange,
        onLimitChange,
        adapterOptions: {
            show_header: showHeaderAdapterOption = true,
            skin = 'dark',
        } = {},
        options: {
            showHeader: showHeaderOption = true,
        },
        page,
        pageCount,
        paginated,
    }: ListAdapterProps = props;

    if (!active && loading) {
        return <Loader />;
    }

    const table = (
        <Table
            buttons={self.getButtons()}
            onAllSelectionChange={onAllSelectionChange}
            onRowCollapse={self.handleRowCollapse}
            onRowExpand={self.handleRowExpand}
            onRowSelectionChange={onItemSelectionChange}
            selectInFirstCell={true}
            selectMode="multiple"
            skin={(skin as any)}
        >
            {showHeaderAdapterOption && showHeaderOption ?
                <Table.Header>
                    {self.renderHeaderCells()}
                </Table.Header>
                : null
            }
            <Table.Body>
                {self.renderRows(data)}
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
            onPageChange={self.handlePageChange}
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
        self.handleRowCollapse = action((rowId: string | number) => {
            self.props.onItemDeactivate(rowId);
        });

        self.handleRowExpand = action((rowId: string | number) => {
            self.props.onItemActivate(rowId);
        });

        self.getButtons = (item?: Record<string, any> | null | undefined) => {
            const {
                itemActionsProvider,
                onItemClick,
                onItemAdd,
            } = self.props;

            const {
                data: {
                    _permissions: {
                        add: addPermission = true,
                        edit: editPermission = true,
                        view: viewPermission = true,
                    } = {},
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

            if (onItemAdd) {
                buttons.push({
                    disabled: !addPermission,
                    icon: 'su-plus-circle',
                    onClick: onItemAdd,
                });
            }

            if (itemActionsProvider) {
                buttons.push(...itemActionsProvider(item?.data));
            }

            return buttons;
        };

        self.handlePageChange = (page: number) => {
            const {
                onPageChange,
                onItemActivate,
            } = self.props;

            onItemActivate(undefined);

            onPageChange(page);
        };
    },
    methods: {
        renderRows(items: Array<any>, depth: number = 0) {
            const rows: Array<ReactElement<ComponentProps<typeof Table.Row>>> = [];
            const {
                disabledIds,
                selections,
            } = this.props;

            for (const item of items) {
                const {data, hasChildren} = item;

                rows.push(
                    <Table.Row
                        buttons={this.getButtons(item)}
                        depth={depth}
                        disabled={disabledIds.includes(data.id)}
                        expanded={item.children.length > 0}
                        hasChildren={hasChildren}
                        id={data.id}
                        isLoading={this.props.active === data.id && this.props.loading}
                        key={data.id}
                        selected={selections.includes(data.id)}
                    >
                        {this.renderCells(data)}
                    </Table.Row>
                );

                rows.push(...this.renderRows(item.children, depth + 1));
            }

            return rows;
        },
    },
    statics: {
        LoadingStrategy: DefaultLoadingStrategy,
        StructureStrategy: TreeStructureStrategy,
        icon: 'su-tree-list',
    },
}), AbstractTableAdapter);
