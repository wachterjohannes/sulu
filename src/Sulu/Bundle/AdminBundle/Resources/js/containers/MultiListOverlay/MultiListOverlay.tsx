import React from 'react';
import {comparer, computed, observable, reaction} from 'mobx';
import {extendable} from '../../compat/extendable';
import ListStore from '../../containers/List/stores/ListStore';
import ListOverlay from '../ListOverlay';
import type {IObservableValue} from 'mobx';
import type {ObservableOptions} from '../List/types';
import type {OverlayType} from '../ListOverlay';

const USER_SETTINGS_KEY = 'multi_list_overlay';

type Props = {
    adapter: string,
    allowActivateForDisabledItems?: boolean,
    clearSelectionOnClose: boolean,
    confirmLoading?: boolean,
    disabledIds: Array<string | number>,
    excludedIds: Array<string | number>,
    itemDisabledCondition?: string | null | undefined,
    itemDisabledConditionData?: Record<string, unknown>,
    listKey: string,
    locale?: IObservableValue<string | undefined> | null | undefined,
    onClose: () => void,
    onConfirm: (selectedItems: Array<Record<string, any>>) => void,
    open: boolean,
    options?: Record<string, any>,
    overlayType: OverlayType,
    preloadSelectedItems: boolean,
    preSelectedItems: Array<Record<string, any>>,
    reloadOnOpen?: boolean,
    resourceKey: string,
    title: string,
};

interface MultiListOverlaySelf {
    listStore: ListStore,
    page: IObservableValue<number>,
    excludedIdsDisposer: () => void,
    changeOptionsDisposer: () => any,
    handleConfirm: () => void,
}

export default extendable(function MultiListOverlay(props: Props, self: MultiListOverlaySelf) {
    const {
        adapter,
        allowActivateForDisabledItems,
        clearSelectionOnClose,
        confirmLoading,
        disabledIds,
        itemDisabledCondition,
        itemDisabledConditionData,
        onClose,
        open,
        overlayType,
        preSelectedItems,
        reloadOnOpen,
        title,
    } = props;

    return (
        <ListOverlay
            adapter={adapter}
            allowActivateForDisabledItems={allowActivateForDisabledItems}
            clearSelectionOnClose={clearSelectionOnClose}
            confirmLoading={confirmLoading}
            disabledIds={disabledIds}
            itemDisabledCondition={itemDisabledCondition}
            itemDisabledConditionData={itemDisabledConditionData}
            listStore={self.listStore}
            onClose={onClose}
            onConfirm={self.handleConfirm}
            open={open}
            overlayType={overlayType}
            preSelectedItems={preSelectedItems}
            reloadOnOpen={reloadOnOpen}
            title={title}
        />
    );
}, {
    defaultProps: {
        clearSelectionOnClose: false,
        disabledIds: [],
        excludedIds: [],
        overlayType: 'overlay',
        preloadSelectedItems: true,
        preSelectedItems: [],
    },
    setup(self) {
        self.page = observable.box(1);

        self.handleConfirm = () => {
            self.props.onConfirm(self.listStore.selections);
        };

        const excludedIds = computed(
            () => self.props.excludedIds.length ? self.props.excludedIds : undefined,
            {equals: comparer.structural}
        );
        self.excludedIdsDisposer = excludedIds.observe(() => self.listStore.clear());

        const {listKey, locale, options, preloadSelectedItems, preSelectedItems, resourceKey} = self.props;
        const observableOptions: ObservableOptions = {page: self.page, excludedIds};

        if (locale) {
            observableOptions.locale = locale;
        }

        self.listStore = new ListStore(
            resourceKey,
            listKey,
            USER_SETTINGS_KEY,
            observableOptions,
            options,
            undefined,
            preloadSelectedItems ? preSelectedItems.map((preSelectedItem) => preSelectedItem.id) : undefined
        );

        self.changeOptionsDisposer = reaction(
            () => self.props.options,
            (options) => {
                // reset liststore to reload whole tree instead of children of current active item
                self.listStore.reset();
                // set selected items as initialSelectionIds to expand them in case of a tree
                self.listStore.initialSelectionIds = self.listStore.selectionIds;
                self.listStore.options = {...self.listStore.options, ...options};
            },
            {equals: comparer.structural}
        );
    },
    methods: {
        componentWillUnmount() {
            this.listStore.destroy();
            this.excludedIdsDisposer();
            this.changeOptionsDisposer();
        },
    },
});
