import React from 'react';
import {autorun, comparer, computed, observable, reaction} from 'mobx';
import {extendable} from '../../compat/extendable';
import ListStore from '../../containers/List/stores/ListStore';
import ListOverlay from '../ListOverlay';
import type {IObservableValue} from 'mobx';
import type {ObservableOptions} from '../List/types';
import type {OverlayType} from '../ListOverlay';

const USER_SETTINGS_KEY = 'single_list_overlay';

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
    metadataOptions?: Record<string, any> | null | undefined,
    onClose: () => void,
    onConfirm: (selectedItem: Record<string, any>) => void,
    open: boolean,
    options?: Record<string, any>,
    overlayType: OverlayType,
    preSelectedItem?: Record<string, any> | null | undefined,
    reloadOnOpen?: boolean,
    resourceKey: string,
    title: string,
};

interface SingleListOverlaySelf {
    page: IObservableValue<number>,
    listStore: ListStore,
    excludedIdsDisposer: () => void,
    changeOptionsDisposer: () => any,
    selectionDisposer: () => void,
    handleConfirm: () => void,
}

export default extendable(function SingleListOverlay(props: Props, self: SingleListOverlaySelf) {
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
        preSelectedItem,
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
            preSelectedItems={preSelectedItem ? [preSelectedItem] : undefined}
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
    },
    setup(self) {
        self.page = observable.box(1);

        self.handleConfirm = () => {
            if (self.listStore.selections.length > 1) {
                throw new Error(
                    'The SingleListOverlay can only handle single selection.'
                    + 'This should not happen and is likely a bug.'
                );
            }

            self.props.onConfirm(self.listStore.selections[0]);
        };

        const excludedIds = computed(
            () => self.props.excludedIds.length ? self.props.excludedIds : undefined,
            {equals: comparer.structural}
        );
        self.excludedIdsDisposer = excludedIds.observe(() => self.listStore.clear());

        const {listKey, locale, metadataOptions, options, preSelectedItem, resourceKey} = self.props;
        const observableOptions: ObservableOptions = {page: self.page, excludedIds};

        if (locale) {
            observableOptions.locale = locale;
        }

        const initialSelectionIds: Array<string | number> = [];
        if (preSelectedItem) {
            initialSelectionIds.push(preSelectedItem.id);
        }
        self.listStore = new ListStore(
            resourceKey,
            listKey,
            USER_SETTINGS_KEY,
            observableOptions,
            options,
            metadataOptions,
            initialSelectionIds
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

        self.selectionDisposer = autorun(() => {
            const {selections} = self.listStore;

            if (selections.length <= 1) {
                return;
            }

            const selection = selections[selections.length - 1];

            if (!selection) {
                return;
            }

            self.listStore.clearSelection();
            self.listStore.select(selection);
        });
    },
    methods: {
        componentWillUnmount() {
            this.listStore.destroy();
            this.excludedIdsDisposer();
            this.changeOptionsDisposer();
            this.selectionDisposer();
        },
    },
});
