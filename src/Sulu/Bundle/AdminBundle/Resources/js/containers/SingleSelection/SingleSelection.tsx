import React, {Fragment} from 'react';
import {action, decorate, observable, reaction, toJS} from 'mobx';
import jexl from 'jexl';
import {extendable} from '../../compat/extendable';
import SingleItemSelection from '../../components/SingleItemSelection';
import PublishIndicator from '../../components/PublishIndicator';
import CroppedText from '../../components/CroppedText';
import SingleSelectionStore from '../../stores/SingleSelectionStore';
import SingleListOverlay from '../SingleListOverlay';
import singleSelectionStyles from './singleSelection.scss';
import type {IObservableValue} from 'mobx';

type Props = {
    adapter: string,
    allowDeselectForDisabledItems: boolean,
    detailOptions?: Record<string, any>,
    disabled: boolean,
    disabledIds: Array<string | number>,
    displayProperties: Array<string>,
    emptyText: string,
    icon: string,
    itemDisabledCondition?: string | null | undefined,
    itemDisabledConditionData?: Record<string, unknown>,
    listKey: string,
    listOptions?: Record<string, any>,
    locale?: IObservableValue<string> | null | undefined,
    onChange: (
        selectedIds?: string | null | undefined | number,
        selectedItem?: Record<string, any> | null | undefined
    ) => void,
    onItemClick?: (id?: number | null | undefined | string, item?: Record<string, any> | null | undefined) => void,
    overlayTitle: string,
    resourceKey: string,
    value: string | null | undefined | number,
};

interface SingleSelectionSelf {
    singleSelectionStore: SingleSelectionStore<string | number>,
    changeDisposer: () => any,
    overlayOpen: boolean,
    openOverlay(): void,
    closeOverlay(): void,
    handleOverlayOpen: () => void,
    handleOverlayClose: () => void,
    handleOverlayConfirm: (selectedItem: Record<string, any>) => void,
    handleRemove: () => void,
}

const SingleSelection = extendable(function SingleSelection(props: Props, self: SingleSelectionSelf) {
    const {
        adapter,
        allowDeselectForDisabledItems,
        listKey,
        disabled,
        disabledIds,
        displayProperties,
        emptyText,
        icon,
        itemDisabledCondition,
        itemDisabledConditionData,
        locale,
        listOptions,
        onItemClick,
        overlayTitle,
        resourceKey,
    } = props;
    const {item, loading} = self.singleSelectionStore;
    const columns = displayProperties.length;

    // the item wins over the extra data, so a form value can never change what a property means
    const itemDisabled = (!!item && disabledIds.includes(item.id)) ||
        (
            !!item
            && !!itemDisabledCondition
            && jexl.evalSync(itemDisabledCondition, {...itemDisabledConditionData, ...item})
        );

    const published = item ? item.published : undefined;
    const publishedState = item ? item.publishedState : undefined;

    return (
        <Fragment>
            <SingleItemSelection
                allowRemoveWhileItemDisabled={allowDeselectForDisabledItems}
                disabled={disabled}
                emptyText={emptyText}
                id={item && item.id}
                itemDisabled={itemDisabled}
                leftButton={{
                    icon,
                    onClick: self.handleOverlayOpen,
                }}
                loading={loading}
                onItemClick={onItemClick}
                onRemove={item ? self.handleRemove : undefined}
                value={item || undefined}
            >
                {item &&
                    <div className={singleSelectionStyles.itemContainer}>
                        {(publishedState !== undefined || published !== undefined) &&
                            !(publishedState && published) &&
                                <div className={singleSelectionStyles.publishIndicator}>
                                    <PublishIndicator
                                        draft={!publishedState}
                                        published={!!published}
                                    />
                                </div>
                        }

                        <div className={singleSelectionStyles.columnList}>
                            {displayProperties.map((displayProperty) => (
                                <span
                                    className={singleSelectionStyles.itemColumn}
                                    key={displayProperty}
                                    style={{width: 100 / columns + '%'}}
                                >
                                    <CroppedText>{item[displayProperty]}</CroppedText>
                                </span>
                            ))}
                        </div>
                    </div>
                }
            </SingleItemSelection>
            {!loading &&
                <SingleListOverlay
                    adapter={adapter}
                    disabledIds={disabledIds}
                    itemDisabledCondition={itemDisabledCondition}
                    itemDisabledConditionData={itemDisabledConditionData}
                    listKey={listKey}
                    locale={locale}
                    onClose={self.handleOverlayClose}
                    onConfirm={self.handleOverlayConfirm}
                    open={self.overlayOpen}
                    options={listOptions}
                    preSelectedItem={item}
                    resourceKey={resourceKey}
                    title={overlayTitle}
                />
            }
        </Fragment>
    );
}, {
    defaultProps: {
        allowDeselectForDisabledItems: false,
        disabled: false,
        disabledIds: [],
        icon: 'su-plus',
    },
    setup(self) {
        self.handleOverlayOpen = action(() => {
            self.openOverlay();
        });

        self.handleOverlayClose = action(() => {
            self.closeOverlay();
        });

        self.handleOverlayConfirm = (selectedItem: Record<string, any>) => {
            // need to load the whole item as the object returned from the overlay may not contain all displayProperties
            self.singleSelectionStore.loadItem(selectedItem.id);
            self.closeOverlay();
        };

        self.handleRemove = () => {
            self.singleSelectionStore.clear();
        };

        const {detailOptions, locale, resourceKey, value} = self.props;

        // TODO instead of creating the store here and passing the props required for self, we should pass a store prop
        self.singleSelectionStore = new SingleSelectionStore(resourceKey, value, locale, detailOptions);
        self.changeDisposer = reaction(
            () => self.singleSelectionStore.item === undefined
                ? undefined // self value is returned if nothing was assigned
                : self.singleSelectionStore.item === null
                    ? null // self value is returned if something was assigned but was deleted
                    : self.singleSelectionStore.item.id,
            (loadedItemId?: string | null | undefined | number) => {
                const {onChange, value} = self.props;

                if (value !== loadedItemId) {
                    onChange(loadedItemId, self.singleSelectionStore.item);
                }
            }
        );
    },
    methods: {
        overlayOpen: false,

        componentDidUpdate() {
            const newId = toJS(this.props.value);
            const loadedId = this.singleSelectionStore.item ? this.singleSelectionStore.item.id : undefined;

            if (loadedId !== newId) {
                this.singleSelectionStore.loadItem(newId);
            }
        },

        componentWillUnmount() {
            this.changeDisposer();
        },

        openOverlay() {
            this.overlayOpen = true;
        },

        closeOverlay() {
            this.overlayOpen = false;
        },
    },
});

decorate(SingleSelection, {
    overlayOpen: observable,
    openOverlay: action,
    closeOverlay: action,
});

export default SingleSelection;
