import React, {Fragment} from 'react';
import {action, comparer, decorate, observable, reaction, toJS} from 'mobx';
import equals from 'fast-deep-equal';
import jexl from 'jexl';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import CroppedText from '../../components/CroppedText';
import MultiItemSelection from '../../components/MultiItemSelection';
import PublishIndicator from '../../components/PublishIndicator';
import MultiSelectionStore from '../../stores/MultiSelectionStore';
import MultiListOverlay from '../MultiListOverlay';
import multiSelectionStyles from './multiSelection.scss';
import type {IObservableValue} from 'mobx';

// The "fields" request parameter restricts the properties returned by the API. The display properties have to be
// requested as well, otherwise the already selected items would be rendered as empty rows.
function addDisplayPropertiesToFields(options: Record<string, any>, displayProperties: Array<string>) {
    const {fields} = options;

    if (fields === undefined || displayProperties.length === 0) {
        return options;
    }

    const requestedFields = typeof fields === 'string' ? fields.split(',') : fields;

    return {...options, fields: [...new Set([...requestedFields, ...displayProperties])]};
}

type Props = {
    adapter: string,
    allowDeselectForDisabledItems: boolean,
    disabled: boolean,
    disabledIds: Array<string | number>,
    displayProperties: Array<string>,
    icon: string,
    itemDisabledCondition?: string | null | undefined,
    itemDisabledConditionData?: Record<string, unknown>,
    label?: string,
    listKey: string,
    locale?: IObservableValue<string> | null | undefined,
    onChange: (selectedIds: Array<string | number>) => void,
    onItemClick?: (id: number | string, item?: Record<string, any> | null | undefined) => void,
    options: Record<string, any>,
    overlayTitle: string,
    resourceKey: string,
    sortable: boolean,
    value: Array<string | number>,
};

interface MultiSelectionSelf {
    selectionStore: MultiSelectionStore<string | number>,
    changeSelectionDisposer: () => any,
    changeOptionsDisposer: () => any,
    overlayOpen: boolean,
    closeOverlay(): void,
    openOverlay(): void,
    handleOverlayOpen: () => void,
    handleOverlayClose: () => void,
    handleOverlayConfirm: (selectedItems: Array<Record<string, any>>) => void,
    handleRemove: (id: number | string) => void,
    handleSorted: (oldItemIndex: number, newItemIndex: number) => void,
}

const MultiSelection = extendable(function MultiSelection(props: Props, self: MultiSelectionSelf) {
    const {
        adapter,
        allowDeselectForDisabledItems,
        listKey,
        disabled,
        disabledIds,
        displayProperties,
        icon,
        itemDisabledCondition,
        itemDisabledConditionData,
        label,
        locale,
        onItemClick,
        options,
        overlayTitle,
        resourceKey,
        sortable,
    } = props;

    const {items, loading} = self.selectionStore;
    const columns = displayProperties.length;

    return (
        <Fragment>
            <MultiItemSelection
                disabled={disabled}
                label={label}
                leftButton={{
                    icon,
                    onClick: self.handleOverlayOpen,
                }}
                loading={loading}
                onItemClick={onItemClick}
                onItemRemove={self.handleRemove}
                onItemsSorted={self.handleSorted}
                sortable={sortable}
            >
                {items.map((item, index) => {
                    // the item wins over the extra data, so a form value can never change what a property means
                    const itemDisabled = disabledIds.includes(item.id) ||
                        (
                            !!itemDisabledCondition
                            && jexl.evalSync(itemDisabledCondition, {...itemDisabledConditionData, ...item})
                        );

                    const itemColumnClass = classNames(
                        multiSelectionStyles.itemColumn,
                        {
                            [multiSelectionStyles.disabled]: itemDisabled,
                        }
                    );

                    const {published = undefined, publishedState = undefined} = item;

                    return (
                        <MultiItemSelection.Item
                            allowRemoveWhileDisabled={allowDeselectForDisabledItems}
                            disabled={itemDisabled}
                            id={item.id}
                            index={index + 1}
                            key={item.id}
                            value={item}
                        >
                            <div className={multiSelectionStyles.itemContainer}>
                                {(publishedState !== undefined || published !== undefined) &&
                                    !(publishedState && published) &&
                                        <div className={multiSelectionStyles.publishIndicator}>
                                            <PublishIndicator
                                                draft={!publishedState}
                                                published={!!published}
                                            />
                                        </div>
                                }

                                <div className={multiSelectionStyles.columnList}>
                                    {displayProperties.map((displayProperty) => (
                                        <span
                                            className={itemColumnClass}
                                            key={displayProperty}
                                            style={{width: 100 / columns + '%'}}
                                        >
                                            <CroppedText>{item[displayProperty]}</CroppedText>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </MultiItemSelection.Item>
                    );
                })}
            </MultiItemSelection>
            <MultiListOverlay
                adapter={adapter}
                disabledIds={disabledIds}
                itemDisabledCondition={itemDisabledCondition}
                itemDisabledConditionData={itemDisabledConditionData}
                listKey={listKey}
                locale={locale}
                onClose={self.handleOverlayClose}
                onConfirm={self.handleOverlayConfirm}
                open={self.overlayOpen}
                options={options}
                preSelectedItems={items}
                resourceKey={resourceKey}
                title={overlayTitle}
            />
        </Fragment>
    );
}, {
    defaultProps: {
        allowDeselectForDisabledItems: false,
        disabled: false,
        disabledIds: [],
        displayProperties: [],
        icon: 'su-plus',
        options: {},
        sortable: true,
        value: [],
    },
    setup(self) {
        self.handleOverlayOpen = action(() => {
            self.openOverlay();
        });

        self.handleOverlayClose = action(() => {
            self.closeOverlay();
        });

        self.handleOverlayConfirm = (selectedItems: Array<Record<string, any>>) => {
            self.selectionStore.set(selectedItems);
            self.closeOverlay();
        };

        self.handleRemove = (id: number | string) => {
            self.selectionStore.removeById(id);
        };

        self.handleSorted = (oldItemIndex: number, newItemIndex: number) => {
            self.selectionStore.move(oldItemIndex, newItemIndex);
        };

        const {displayProperties, locale, options, resourceKey, value} = self.props;

        // TODO instead of creating the store here and passing the props required for self, we should pass a store prop
        self.selectionStore = new MultiSelectionStore(
            resourceKey,
            value,
            locale,
            'ids',
            addDisplayPropertiesToFields(options, displayProperties)
        );

        self.changeSelectionDisposer = reaction(
            () => (self.selectionStore.items.map((item) => item.id)),
            (loadedItemIds: Array<string | number>) => {
                const {onChange, value} = self.props;

                if (!equals(toJS(value), toJS(loadedItemIds))) {
                    onChange(loadedItemIds);
                }
            }
        );

        self.changeOptionsDisposer = reaction(
            () => self.props.options,
            (options) => {
                self.selectionStore.setRequestParameters(
                    addDisplayPropertiesToFields(options, self.props.displayProperties)
                );
                self.selectionStore.loadItems(self.props.value);
            },
            {equals: comparer.structural}
        );
    },
    methods: {
        overlayOpen: false,

        componentDidUpdate() {
            const newIds = toJS(this.props.value);
            const loadedIds = toJS(this.selectionStore.items.map((item) => item.id));

            newIds.sort();
            loadedIds.sort();
            if (!equals(newIds, loadedIds)) {
                this.selectionStore.loadItems(newIds);
            }
        },

        componentWillUnmount() {
            this.changeSelectionDisposer();
            this.changeOptionsDisposer();
        },

        closeOverlay() {
            this.overlayOpen = false;
        },

        openOverlay() {
            this.overlayOpen = true;
        },
    },
});

decorate(MultiSelection, {
    overlayOpen: observable,
    closeOverlay: action,
    openOverlay: action,
});

export default MultiSelection;
