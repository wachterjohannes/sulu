import React from 'react';
import {action, autorun, decorate, isArrayLike, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {ListStore} from 'sulu-admin-bundle/containers';
import {Overlay} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import MediaCollection from '../MediaCollection';
import CollectionStore from '../../stores/CollectionStore';
import mediaSelectionOverlayStyles from './mediaSelectionOverlay.scss';
import type {IObservableValue} from 'mobx';

const MEDIA_RESOURCE_KEY = 'media';
const COLLECTIONS_RESOURCE_KEY = 'collections';
const USER_SETTINGS_KEY = 'media_selection_overlay';

type Props = {
    collectionId: IObservableValue<string | null | undefined | number>,
    collectionListStore: ListStore,
    confirmLoading: boolean,
    locale: IObservableValue<string>,
    mediaListStore: ListStore,
    onClose: () => void,
    onConfirm: (selectedMedia: Array<Record<string, any>>) => void,
    open: boolean,
};

interface MediaSelectionOverlaySelf {
    collectionStore: CollectionStore,
    showMediaUploadOverlay: boolean,
    updateCollectionStoreDisposer: () => void,
    updateCollectionStore(collectionId?: string | null | undefined | number): void,
    handleCollectionNavigate: (collectionId?: string | null | undefined | number) => void,
    handleUploadOverlayOpen: () => void,
    handleUploadOverlayClose: () => void,
    handleClose: () => void,
    handleSelectionReset: () => void,
    handleConfirm: () => void,
}

const MediaSelectionOverlay = extendable(function MediaSelectionOverlay(props: Props, self: MediaSelectionOverlaySelf) {
    const {
        collectionListStore,
        confirmLoading,
        mediaListStore,
        open,
        locale,
    } = props;

    const overlayActions = [{
        title: translate('sulu_media.reset_selection'),
        onClick: self.handleSelectionReset,
    }];

    return (
        <Overlay
            actions={overlayActions}
            confirmDisabled={!mediaListStore.selections.length}
            confirmLoading={confirmLoading}
            confirmText={translate('sulu_admin.confirm')}
            onClose={self.handleClose}
            onConfirm={self.handleConfirm}
            open={open}
            title={translate('sulu_media.select_media_plural')}
        >
            <div className={mediaSelectionOverlayStyles.overlay}>
                <MediaCollection
                    collectionListStore={collectionListStore}
                    collectionStore={self.collectionStore}
                    locale={locale}
                    mediaListAdapters={['media_card_selection', 'table']}
                    mediaListStore={mediaListStore}
                    onCollectionNavigate={self.handleCollectionNavigate}
                    onUploadOverlayClose={self.handleUploadOverlayClose}
                    onUploadOverlayOpen={self.handleUploadOverlayOpen}
                    overlayType="dialog"
                    uploadOverlayOpen={self.showMediaUploadOverlay}
                />
            </div>
        </Overlay>
    );
}, {
    defaultProps: {
        confirmLoading: false,
    },
    setup(self) {
        self.handleCollectionNavigate = action((collectionId?: string | null | undefined | number) => {
            self.props.collectionId.set(collectionId);

            self.props.collectionListStore.clear();
            self.props.collectionListStore.setPage(1);

            self.props.mediaListStore.clear();
            self.props.mediaListStore.setPage(1);
        });

        self.handleUploadOverlayOpen = action(() => {
            self.showMediaUploadOverlay = true;
        });

        self.handleUploadOverlayClose = action(() => {
            self.showMediaUploadOverlay = false;
        });

        self.handleClose = () => {
            self.props.onClose();
        };

        self.handleSelectionReset = () => {
            self.props.mediaListStore.clearSelection();
        };

        self.handleConfirm = () => {
            self.props.onConfirm(self.props.mediaListStore.selections);
        };

        self.updateCollectionStoreDisposer = autorun(() => self.updateCollectionStore(self.props.collectionId.get()));
    },
    methods: {
        componentDidUpdate(prevProps: Props) {
            const {mediaListStore, open} = this.props;

            if (prevProps.open === true && open === false) {
                mediaListStore.clearSelection();
            }
        },

        showMediaUploadOverlay: false,

        componentWillUnmount() {
            if (this.collectionStore) {
                this.collectionStore.destroy();
            }

            if (this.updateCollectionStoreDisposer) {
                this.updateCollectionStoreDisposer();
            }
        },

        updateCollectionStore(collectionId?: string | null | undefined | number) {
            if (this.collectionStore) {
                this.collectionStore.destroy();
            }

            this.collectionStore = new CollectionStore(collectionId, this.props.locale);
        },
    },
    statics: {
        createCollectionListStore(
            collectionId: IObservableValue<string | null | undefined | number>,
            locale: IObservableValue<string>
        ) {
            return new ListStore(
                COLLECTIONS_RESOURCE_KEY,
                COLLECTIONS_RESOURCE_KEY,
                USER_SETTINGS_KEY,
                {
                    page: observable.box(1),
                    locale,
                    parentId: collectionId,
                }
            );
        },
        createMediaListStore(
            collectionId: IObservableValue<string | null | undefined | number>,
            excludedIds: {get(): Array<number> | undefined},
            locale: IObservableValue<string>,
            types?: Array<string> | null | undefined,
            classifications?: Array<string> | null | undefined
        ) {
            const options: Record<string, any> = {};

            options.limit = 50;
            options.fields = [
                'id',
                'type',
                'name',
                'size',
                'title',
                'mimeType',
                'subVersion',
                'thumbnails',
            ];

            // @ts-ignore TypeScript does not know that isArrayLike(value) means that value is an array
            if (isArrayLike(types) && types.length > 0) {
                // @ts-ignore TypeScript does not know that isArrayLike(value) means that value is an array
                options.types = types.join(',');
            }

            // @ts-ignore TypeScript does not know that isArrayLike(value) means that value is an array
            if (isArrayLike(classifications) && classifications.length > 0) {
                // @ts-ignore TypeScript does not know that isArrayLike(value) means that value is an array
                options.classifications = classifications.join(',');
            }

            return new ListStore(
                MEDIA_RESOURCE_KEY,
                MEDIA_RESOURCE_KEY,
                USER_SETTINGS_KEY,
                {
                    page: observable.box(1),
                    collection: collectionId,
                    excludedIds,
                    locale,
                },
                options
            );
        },
    },
});

decorate(MediaSelectionOverlay, {
    collectionStore: observable,
    showMediaUploadOverlay: observable,
    updateCollectionStore: action,
});

export default MediaSelectionOverlay;
