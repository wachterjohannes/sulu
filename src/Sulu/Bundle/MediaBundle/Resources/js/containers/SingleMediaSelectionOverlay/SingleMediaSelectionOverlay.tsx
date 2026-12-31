import React from 'react';
import {autorun, comparer, computed, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {ListStore} from 'sulu-admin-bundle/containers';
import MediaSelectionOverlay from '../MediaSelectionOverlay';
import type {IObservableValue} from 'mobx';

type Props = {
    classifications: Array<string>,
    excludedIds: Array<number>,
    locale: IObservableValue<string>,
    onClose: () => void,
    onConfirm: (selectedMedia: Record<string, any>) => void,
    open: boolean,
    types: Array<string>,
};

interface SingleMediaSelectionOverlaySelf {
    collectionId: IObservableValue<string | null | undefined | number>,
    mediaListStore: ListStore,
    collectionListStore: ListStore,
    excludedIdsDisposer: () => void,
    mediaSelectionDisposer: () => void,
    handleConfirm: () => void,
}

const SingleMediaSelectionOverlay = extendable(function SingleMediaSelectionOverlay(
    props: Props,
    self: SingleMediaSelectionOverlaySelf
) {
    const {
        onClose,
        open,
        locale,
    } = props;

    return (
        <MediaSelectionOverlay
            collectionId={self.collectionId}
            collectionListStore={self.collectionListStore}
            locale={locale}
            mediaListStore={self.mediaListStore}
            onClose={onClose}
            onConfirm={self.handleConfirm}
            open={open}
        />
    );
}, {
    defaultProps: {
        classifications: [],
        excludedIds: [],
        types: [],
    },
    setup(self) {
        self.collectionId = observable.box();

        self.handleConfirm = () => {
            if (self.mediaListStore.selections.length > 1) {
                throw new Error(
                    'The SingleMediaSelectionOverlay can only handle single selection.'
                    + 'This should not happen and is likely a bug.'
                );
            }

            self.props.onConfirm(self.mediaListStore.selections[0]);
        };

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

        self.mediaSelectionDisposer = autorun(() => {
            const {selections} = self.mediaListStore;

            if (selections.length <= 1) {
                return;
            }

            const selection = selections[selections.length - 1];

            if (!selection) {
                return;
            }

            self.mediaListStore.clearSelection();
            self.mediaListStore.select(selection);
        });
    },
    methods: {
        componentWillUnmount() {
            this.mediaListStore.destroy();
            this.collectionListStore.destroy();
            this.excludedIdsDisposer();
            this.mediaSelectionDisposer();
        },
    },
});

export default SingleMediaSelectionOverlay;
