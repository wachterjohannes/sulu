import React from 'react';
import {comparer, computed, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {ListStore} from 'sulu-admin-bundle/containers';
import MediaSelectionOverlay from '../MediaSelectionOverlay';
import type {IObservableValue} from 'mobx';

type Props = {
    classifications: Array<string>,
    confirmLoading: boolean,
    excludedIds: Array<number>,
    locale: IObservableValue<string>,
    onClose: () => void,
    onConfirm: (selectedMedia: Array<Record<string, any>>) => void,
    open: boolean,
    types: Array<string>,
};

interface MultiMediaSelectionOverlaySelf {
    collectionId: IObservableValue<string | null | undefined | number>,
    mediaListStore: ListStore,
    collectionListStore: ListStore,
    excludedIdsDisposer: () => void,
}

const MultiMediaSelectionOverlay = extendable(function MultiMediaSelectionOverlay(
    props: Props,
    self: MultiMediaSelectionOverlaySelf
) {
    const {
        confirmLoading,
        onClose,
        onConfirm,
        open,
        locale,
    } = props;

    return (
        <MediaSelectionOverlay
            collectionId={self.collectionId}
            collectionListStore={self.collectionListStore}
            confirmLoading={confirmLoading}
            locale={locale}
            mediaListStore={self.mediaListStore}
            onClose={onClose}
            onConfirm={onConfirm}
            open={open}
        />
    );
}, {
    defaultProps: {
        classifications: [],
        confirmLoading: false,
        excludedIds: [],
        types: [],
    },
    setup(self) {
        self.collectionId = observable.box();

        const excludedIds = computed(
            () => self.props.excludedIds.length ? self.props.excludedIds : undefined,
            {equals: comparer.structural}
        );
        self.excludedIdsDisposer = excludedIds.observe(() => self.mediaListStore.clear());

        self.mediaListStore = MediaSelectionOverlay.createMediaListStore(
            self.collectionId,
            excludedIds,
            self.props.locale,
            self.props.types,
            self.props.classifications
        );
        self.collectionListStore = MediaSelectionOverlay.createCollectionListStore(
            self.collectionId,
            self.props.locale
        );
    },
    methods: {
        componentWillUnmount() {
            this.mediaListStore.destroy();
            this.collectionListStore.destroy();
            this.excludedIdsDisposer();
        },
    },
});

export default MultiMediaSelectionOverlay;
