import React, {Fragment} from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {MultiItemSelection} from 'sulu-admin-bundle/components';
import {MultiListOverlay} from 'sulu-admin-bundle/containers';
import {arrayMove} from 'sulu-admin-bundle/utils';
import TeaserStore from './stores/TeaserStore';
import Item from './Item';
import teaserProviderRegistry from './registries/teaserProviderRegistry';
import type {IObservableValue} from 'mobx';
import type {PresentationItem, TeaserItem, TeaserSelectionValue} from './types';

type Props = {
    disabled: boolean,
    locale: IObservableValue<string>,
    onChange: (arg0: TeaserSelectionValue) => void,
    onItemClick?: (id: number | string, item?: TeaserItem | null | undefined) => void,
    presentations?: Array<PresentationItem>,
    value: TeaserSelectionValue,
};

const ID_SEPERATOR = ';';

function getUniqueId(teaserItem: TeaserItem) {
    return teaserItem.type + ';' + teaserItem.id;
}

function extractUniqueId(id: string) {
    const splitId = id.split(ID_SEPERATOR);

    return {
        id: splitId[1],
        type: splitId[0],
    };
}

type Self = {
    editIds: Array<number | string>,
    openedOverlay: string | null | undefined,
    teaserStore: TeaserStore,
    get teaserItems(): Array<TeaserItem>,
    get presentationOptions(): Array<PresentationItem> | null | undefined,
    get selectedPresentation(): PresentationItem | undefined,
    openItemEdit(id: string): void,
    closeItemEdit(id: string): void,
    handleCancel: (type: string, id: number | string) => void,
    handleEdit: (id: string) => void,
    handleApply: (item: TeaserItem) => void,
    handleRemove: (id: string) => void,
    handleSorted: (oldItemIndex: number, newItemIndex: number) => void,
    handleClose: () => void,
    handleConfirm: (items: Array<Record<string, any>>) => void,
    handleAddClick: (provider?: string | null | undefined) => void,
    handlePresentationClick: (presentation?: string | null | undefined) => void,
};

const TeaserSelection = extendable(function TeaserSelection({disabled, locale, onItemClick, value}: Props, self: Self) {
    const addButtonOptions = teaserProviderRegistry.keys.map((teaserProviderKey) => {
        const teaserProvider = teaserProviderRegistry.get(teaserProviderKey);

        return {
            label: teaserProvider.title,
            value: teaserProviderKey,
        };
    });

    const rightButton = self.presentationOptions
        ? {
            icon: 'su-eye',
            label: self.selectedPresentation && self.selectedPresentation.label,
            onClick: self.handlePresentationClick,
            options: self.presentationOptions,
        }
        : undefined;

    return (
        <Fragment>
            <MultiItemSelection
                disabled={disabled}
                leftButton={{
                    icon: 'su-plus-circle',
                    onClick: self.handleAddClick,
                    options: addButtonOptions,
                }}
                loading={self.teaserStore.loading}
                onItemsSorted={self.handleSorted}
                rightButton={rightButton}
            >
                {self.teaserItems.map((teaserItem, index) => {
                    const teaserId = getUniqueId(teaserItem);

                    return (
                        <MultiItemSelection.Item
                            id={teaserId}
                            index={index + 1}
                            key={teaserId}
                            onClick={self.editIds.includes(teaserId) ? undefined : onItemClick}
                            onEdit={self.editIds.includes(teaserId) ? undefined : self.handleEdit}
                            onRemove={self.handleRemove}
                            value={teaserItem}
                        >
                            <Item
                                description={teaserItem.description}
                                edited={teaserItem.edited}
                                editing={self.editIds.includes(teaserId)}
                                id={teaserItem.id}
                                locale={locale}
                                mediaId={teaserItem.mediaId}
                                onApply={self.handleApply}
                                onCancel={self.handleCancel}
                                title={teaserItem.title}
                                type={teaserItem.type}
                            />
                        </MultiItemSelection.Item>
                    );
                })}
            </MultiItemSelection>
            {teaserProviderRegistry.keys.map((teaserProviderKey) => (
                <MultiListOverlay
                    adapter={teaserProviderRegistry.get(teaserProviderKey).listAdapter}
                    key={teaserProviderKey}
                    listKey={teaserProviderKey}
                    locale={locale}
                    onClose={self.handleClose}
                    onConfirm={self.handleConfirm}
                    open={self.openedOverlay === teaserProviderKey}
                    preloadSelectedItems={false}
                    preSelectedItems={value.items.filter((item) => item.type === teaserProviderKey)}
                    resourceKey={teaserProviderKey}
                    title={teaserProviderRegistry.get(teaserProviderKey).overlayTitle}
                />
            ))}
        </Fragment>
    );
}, {
    defaultProps: {
        disabled: false,
        value: {
            presentAs: undefined,
            items: [],
        },
    },
    statics: {
        Item,
    },
    setup(self) {
        self.handleCancel = action((type, id) => {
            self.closeItemEdit(getUniqueId({id, type}));
        });

        self.handleEdit = action((id) => {
            self.openItemEdit(id);
        });

        self.handleApply = action((item) => {
            const {onChange} = self.props;
            const value = {...self.props.value};

            const editIndex = value.items.findIndex((oldItem) => oldItem.id === item.id);
            value.items[editIndex] = item;

            onChange(value);

            self.closeItemEdit(getUniqueId(item));
        });

        self.handleRemove = (id) => {
            const {onChange, value} = self.props;
            const teaserItem = extractUniqueId(id);

            onChange({
                ...value,
                items: value.items.filter(
                    (item) => item.id.toString() !== teaserItem.id || item.type !== teaserItem.type
                ),
            });
        };

        self.handleSorted = (oldItemIndex, newItemIndex) => {
            const {onChange, value} = self.props;

            onChange({...value, items: arrayMove(value.items, oldItemIndex, newItemIndex)});
        };

        self.handleClose = action(() => {
            self.openedOverlay = undefined;
        });

        self.handleConfirm = action((items) => {
            const {openedOverlay} = self;

            if (!openedOverlay) {
                throw new Error('There was no opened overlay defined! This should not happen and is likely a bug.');
            }

            const {onChange, value} = self.props;

            const oldItems = value.items
                .filter(
                    (currentItem) => currentItem.type !== openedOverlay
                        || items.find((item) => item.id === currentItem.id)
                );

            const newItems = items
                .filter((item) => !oldItems.find((oldItem) => oldItem.id === item.id && oldItem.type === openedOverlay))
                .map((item) => ({id: item.id, type: openedOverlay}));

            onChange({
                ...value,
                items: [...oldItems, ...newItems],
            });

            items.forEach((item) => {
                self.teaserStore.add(openedOverlay, item.id);
            });

            self.openedOverlay = undefined;
        });

        self.handleAddClick = action((provider) => {
            self.openedOverlay = provider;
        });

        self.handlePresentationClick = action((presentation) => {
            const {onChange, value} = self.props;

            onChange({
                ...value,
                presentAs: presentation,
            });
        });

        action(() => {
            const {locale, value} = self.props;

            self.teaserStore = new TeaserStore(locale);

            value.items.forEach((item) => {
                self.teaserStore.add(item.type, item.id);
            });
        })();
    },
    methods: {
        editIds: [],
        openedOverlay: undefined,

        componentWillUnmount() {
            this.teaserStore.destroy();
        },

        get teaserItems(): Array<TeaserItem> {
            return this.props.value.items.map((teaserItem) => ({
                ...this.teaserStore.findById(teaserItem.type, teaserItem.id),
                ...((Object.keys(teaserItem).reduce((clearedTeaserItem, key) => {
                    if (teaserItem[key] !== undefined) {
                        clearedTeaserItem[key] = teaserItem[key];
                    }
                    return clearedTeaserItem;
                }, {}) as any) as TeaserItem),
                edited: !!(teaserItem.description || teaserItem.mediaId || teaserItem.title),
            }));
        },

        get presentationOptions(): Array<PresentationItem> | null | undefined {
            const {presentations} = this.props;

            if (!presentations) {
                return undefined;
            }

            return presentations.map((presentation) => {
                return {
                    label: presentation.label,
                    value: presentation.value,
                };
            });
        },

        get selectedPresentation(): PresentationItem | undefined {
            const {presentations, value} = this.props;
            if (!presentations) {
                return undefined;
            }

            return presentations.find((presentation) => presentation.value === value.presentAs);
        },

        openItemEdit(id: string) {
            this.editIds.push(id);
        },

        closeItemEdit(id: string) {
            this.editIds.splice(this.editIds.findIndex((editId) => editId === id), 1);
        },
    },
});

decorate(TeaserSelection, {
    editIds: observable,
    openedOverlay: observable,
    teaserItems: computed,
    presentationOptions: computed,
});

export default TeaserSelection;
