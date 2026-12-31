import React from 'react';
import {action, decorate, observable, toJS} from 'mobx';
import {extendable} from '../../../compat/extendable';
import ColumnList from '../../../components/ColumnList';
import GhostIndicator from '../../../components/GhostIndicator';
import Icon from '../../../components/Icon';
import PublishIndicator from '../../../components/PublishIndicator';
import {translate} from '../../../utils/Translator';
import DefaultLoadingStrategy from '../loadingStrategies/DefaultLoadingStrategy';
import ColumnStructureStrategy from '../structureStrategies/ColumnStructureStrategy';
import AbstractAdapter, {inherit} from './AbstractAdapter';
import columnListAdapterStyles from './columnListAdapter.scss';
import type {
    ItemButtonConfig,
    ToolbarDropdownOptionConfig,
    ToolbarItemConfig,
} from '../../../components/ColumnList/types';
import type {ReactNode} from 'react';
import type {ListAdapterProps} from '../types';

interface ColumnListAdapterSelf {
    orderColumn: number | null | undefined,
    handleItemClick: (id: string | number) => void,
    handleItemDoubleClick: (id: string | number) => void,
    handleItemSelectionChange: (id: string | number) => void,
    handleOrderChange: (id: string | number, order: number) => Promise<boolean>,
    getIndicators: (item: Record<string, any>) => Array<ReactNode>,
    getButtons: (item: Record<string, any>) => Array<ItemButtonConfig>,
    getToolbarItems: (index: number) => Array<ToolbarItemConfig> | undefined,
}

const ColumnListAdapter = inherit(extendable(function ColumnListAdapter(
    props: ListAdapterProps,
    self: ColumnListAdapterSelf
) {
    const {
        activeItems,
        disabledIds,
        loading,
        selections,
    } = props;

    return (
        <div className={columnListAdapterStyles.columnListAdapter}>
            <ColumnList
                onItemClick={self.handleItemClick}
                onItemDoubleClick={self.handleItemDoubleClick}
                toolbarItemsProvider={self.getToolbarItems}
            >
                {props.data.map((items, index) => (
                    <ColumnList.Column
                        key={index}
                        loading={index >= props.data.length - 1 && loading}
                    >
                        {items.map((item: Record<string, any>, itemIndex: number) => (
                            // TODO: Don't access hasChildren, published, publishedState, title or type directly
                            <ColumnList.Item
                                active={activeItems ? activeItems.includes(item.id) : undefined}
                                buttons={self.getButtons(item)}
                                disabled={disabledIds.includes(item.id)}
                                hasChildren={item.hasChildren}
                                id={item.id}
                                indicators={self.getIndicators(item)}
                                key={item.id}
                                onOrderChange={self.handleOrderChange}
                                order={itemIndex + 1}
                                selected={selections.includes(item.id)}
                                showOrderField={self.orderColumn === index}
                            >
                                {item.title || item.name}
                            </ColumnList.Item>
                        ))}
                    </ColumnList.Column>
                ))}
            </ColumnList>
        </div>
    );
}, {
    defaultProps: {
        data: [],
    },
    setup(self) {
        self.handleItemClick = action((id: string | number) => {
            const {data, onItemActivate} = self.props;

            // TODO: Don't access id directly but use some kind of metadata instead
            if (
                self.orderColumn !== undefined
                && self.orderColumn !== null
                && data[self.orderColumn].some((item) => item.id === id)
            ) {
                return;
            }

            if (onItemActivate) {
                onItemActivate(id);
                self.orderColumn = undefined;
            }
        });

        self.handleItemDoubleClick = action((id: string | number) => {
            const {
                data,
                onItemClick,
            } = self.props;

            // TODO: Don't access id directly but use some kind of metadata instead
            const clickedItem: Record<string, any> = data
                .map((column) => toJS(column))
                .flat()
                .find((item?: any) => item.id === id) || {};

            const {
                _permissions: {
                    view: viewPermission = true,
                } = {},
            } = clickedItem;

            if (onItemClick && viewPermission) {
                onItemClick(id);
            }
        });

        self.handleItemSelectionChange = (id: string | number) => {
            const {onItemSelectionChange, selections} = self.props;
            if (onItemSelectionChange) {
                onItemSelectionChange(id, !selections.includes(id));
            }
        };

        self.handleOrderChange = (id: string | number, order: number) => {
            const {data, onRequestItemOrder} = self.props;

            if (!onRequestItemOrder) {
                throw new Error(
                    'Items were tried to order although there is no onRequestItemOrder callback available.'
                    + ' This should not happen and is likely a bug.'
                );
            }

            if (self.orderColumn === undefined || self.orderColumn === null) {
                throw new Error(
                    'Ordering can only be changed if a column has been selected to be ordered.'
                    + ' This should not happen and is likely a bug.'
                );
            }

            const column = data[self.orderColumn];
            const itemsCount = column.length;
            if (order > itemsCount) {
                order = itemsCount;
            }

            return onRequestItemOrder(id, order).then(({ordered}) => ordered);
        };

        self.getIndicators = (item: Record<string, any>) => {
            if (item.ghostLocale) {
                return [<GhostIndicator key="ghost" locale={item.ghostLocale} />];
            }

            const indicators: Array<ReactNode> = [];

            if (item._hasPermissions) {
                indicators.push(<Icon key="permissions" name="su-permissions" />);
            }

            if (item.linkProvider === 'external') {
                indicators.push(<Icon key="external" name="su-link" />);
            }
            else if (item.linkProvider !== undefined) {
                indicators.push(<Icon key="internal" name="su-link2" />);
            } else if (item.shadowLocale) {
                indicators.push(<Icon key="shadow" name="su-shadow-page" />);
            }

            if (item.publishedState !== undefined || item.published !== undefined) {
                const draft = !item.publishedState;
                const published = !!item.published;

                if (draft || !published) {
                    indicators.push(
                        <PublishIndicator
                            draft={draft}
                            key="publish"
                            published={published}
                        />
                    );
                }
            }

            const {
                adapterOptions: {
                    get_indicators: getAdapterOptionsIndicators,
                } = {},
            } = self.props;

            if (getAdapterOptionsIndicators) {
                if (typeof getAdapterOptionsIndicators !== 'function') {
                    throw new Error('The "get_indicators" option of the ColumnListAdapter must be a function!');
                }

                indicators.push(...getAdapterOptionsIndicators(item));
            }

            return indicators;
        };

        self.getButtons = (item: Record<string, any>) => {
            const {onItemClick, onItemSelectionChange} = self.props;
            const isGhost = !!item.ghostLocale;

            const buttons: Array<ItemButtonConfig> = [];

            const {
                _permissions: {
                    view: viewPermission = true,
                    edit: editPermission = true,
                } = {},
            } = item;

            if (onItemClick) {
                const itemIcon = isGhost
                    ? 'su-plus-circle'
                    : editPermission
                        ? 'su-pen'
                        : 'su-eye';

                buttons.push({
                    icon: itemIcon,
                    onClick: onItemClick,
                    visible: viewPermission,
                });
            }

            if (onItemSelectionChange) {
                const checkButton = {
                    icon: 'su-check',
                    onClick: self.handleItemSelectionChange,
                };
                buttons.push(checkButton);
            }

            return buttons;
        };

        self.getToolbarItems = (index: number) => {
            const {
                activeItems,
                adapterOptions: {
                    display_root_level_toolbar: displayRootLevelToolbar = true,
                } = {},
                data,
                onItemAdd,
                onRequestItemCopy,
                onRequestItemDelete,
                onRequestItemMove,
                onRequestItemOrder,
            } = self.props;

            if (!activeItems) {
                throw new Error(
                    'The ColumnListAdapter does not work without activeItems. '
                    + 'This error should not happen and is likely a bug.'
                );
            }

            if (!displayRootLevelToolbar && !activeItems[index]) {
                return [];
            }

            if (self.orderColumn === index) {
                return [
                    {
                        icon: 'su-times',
                        type: 'button',
                        onClick: action(() => {
                            self.orderColumn = undefined;
                        }),
                    },
                ];
            }

            const toolbarItems: Array<ToolbarItemConfig> = [];
            const parentColumn = data[index - 1];
            const parentItem = parentColumn ? parentColumn.find((item) => item.id === activeItems[index]) : undefined;
            const {
                _permissions: {
                    add: parentAddPermission = true,
                    edit: parentEditPermission = true,
                } = {},
            } = parentItem || {};

            if (onItemAdd && parentAddPermission) {
                toolbarItems.push({
                    icon: 'su-plus-circle',
                    type: 'button',
                    onClick: () => {
                        onItemAdd(activeItems[index]);
                    },
                });
            }

            const hasActiveItem = activeItems[index + 1] !== undefined;
            const column = data[index];
            const item = column ? column.find((item) => item.id === activeItems[index + 1]) : undefined;
            const {
                _permissions: {
                    delete: deletePermission = true,
                    edit: editPermission = true,
                } = {},
            } = item || {};

            const settingOptions: Array<ToolbarDropdownOptionConfig> = [];
            if (onRequestItemDelete) {
                settingOptions.push({
                    disabled: !hasActiveItem || !deletePermission,
                    label: translate('sulu_admin.delete'),
                    onClick: () => {
                        const itemId = activeItems[index + 1];
                        if (!itemId) {
                            throw new Error(
                                'An undefined itemId cannot be deleted! This should not happen and is likely a bug.'
                            );
                        }

                        onRequestItemDelete(itemId);
                    },
                });
            }

            if (onRequestItemMove) {
                settingOptions.push({
                    disabled: !hasActiveItem || !editPermission,
                    label: translate('sulu_admin.move'),
                    onClick: () => {
                        const itemId = activeItems[index + 1];
                        if (!itemId) {
                            throw new Error(
                                'An undefined itemId cannot be deleted! This should not happen and is likely a bug.'
                            );
                        }

                        onRequestItemMove(itemId);
                    },
                });
            }

            if (onRequestItemCopy) {
                settingOptions.push({
                    disabled: !hasActiveItem || !editPermission,
                    label: translate('sulu_admin.copy'),
                    onClick: () => {
                        const itemId = activeItems[index + 1];
                        if (!itemId) {
                            throw new Error(
                                'An undefined itemId cannot be deleted! This should not happen and is likely a bug.'
                            );
                        }

                        onRequestItemCopy(itemId);
                    },
                });
            }

            if (onRequestItemOrder) {
                settingOptions.push({
                    disabled: !parentEditPermission,
                    label: translate('sulu_admin.order'),
                    onClick: action(() => {
                        self.orderColumn = index;
                    }),
                });
            }

            if (settingOptions.length > 0) {
                toolbarItems.push({
                    icon: 'su-cog',
                    type: 'dropdown',
                    options: settingOptions,
                });
            }

            return toolbarItems.length > 0 ? toolbarItems : undefined;
        };
    },
    methods: {
        orderColumn: undefined,
    },
    statics: {
        LoadingStrategy: DefaultLoadingStrategy,
        StructureStrategy: ColumnStructureStrategy,
        icon: 'su-columns',
        searchable: false,
        paginatable: false,
    },
}), AbstractAdapter);

decorate(ColumnListAdapter, {
    orderColumn: observable,
});

export default ColumnListAdapter;
