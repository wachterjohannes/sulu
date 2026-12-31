import React from 'react';
import {action, when} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Divider} from 'sulu-admin-bundle/components';
import {List, ListStore} from 'sulu-admin-bundle/containers';
import {translate} from 'sulu-admin-bundle/utils/Translator';
import CollectionStore from '../../stores/CollectionStore';
import MultiMediaDropzone from '../MultiMediaDropzone';
import CollectionSection from './CollectionSection';
import type {ItemActionsProvider} from 'sulu-admin-bundle/containers/List/types';
import type {OverlayType} from './types';
import type {IObservableValue} from 'mobx';
import type {ComponentProps, ComponentRef} from 'react';

type Props = {
    className?: string,
    collectionListStore: ListStore,
    collectionStore: CollectionStore,
    hideUploadAction: boolean,
    itemActionsProvider?: ItemActionsProvider,
    locale: IObservableValue<string>,
    mediaListAdapters: Array<string>,
    mediaListRef?: (arg0?: ComponentRef<typeof List> | null | undefined) => void,
    mediaListStore: ListStore,
    onCollectionNavigate: (collectionId?: string | null | undefined | number) => void,
    onDeleteError?: (error?: Record<string, any>) => void,
    onMediaNavigate?: (mediaId: string | number) => void,
    onUploadError?: (errors: Array<Record<string, any>>) => void,
    onUploadOverlayClose: () => void,
    onUploadOverlayOpen: () => void,
    overlayType: OverlayType,
    uploadOverlayOpen: boolean,
};

type Permissions = {
    addable: boolean,
    deletable: boolean,
    editable: boolean,
    securable: boolean,
};

interface MediaCollectionSelf {
    getPermissions(): Permissions,
    handleCollectionNavigate: (collectionId?: string | null | undefined | number) => void,
    handleUpload: (media: Array<Record<string, any>>) => void,
    handleUploadError: (errorResponses: Array<Record<string, any>>) => void,
    handleDeleteDependantResourcesCancel: () => void,
}

const MediaCollection = extendable(function MediaCollection(props: Props, self: MediaCollectionSelf) {
    const {
        onDeleteError,
        className,
        collectionListStore,
        collectionStore,
        hideUploadAction,
        itemActionsProvider,
        locale,
        overlayType,
        mediaListAdapters,
        mediaListRef,
        mediaListStore,
        onMediaNavigate,
        onUploadOverlayClose,
        onUploadOverlayOpen,
        uploadOverlayOpen,
    } = props;

    const listActions: ComponentProps<typeof List>['actions'] = [];

    const {addable, deletable, editable, securable} = self.getPermissions();

    if (addable && !hideUploadAction) {
        listActions.push({
            disabled: collectionStore.loading,
            icon: 'su-upload',
            label: translate('sulu_media.upload_file'),
            onClick: onUploadOverlayOpen,
        });
    }

    return (
        <MultiMediaDropzone
            className={className}
            collectionId={collectionStore.id}
            disabled={collectionStore.loading || !addable}
            locale={locale}
            onClose={onUploadOverlayClose}
            onOpen={onUploadOverlayOpen}
            onUpload={self.handleUpload}
            onUploadError={self.handleUploadError}
            open={uploadOverlayOpen}
        >
            <CollectionSection
                addable={addable}
                deletable={deletable}
                editable={editable}
                listStore={collectionListStore}
                locale={locale}
                onCollectionNavigate={self.handleCollectionNavigate}
                onDeleteDependantResourcesCancel={self.handleDeleteDependantResourcesCancel}
                onDeleteError={onDeleteError}
                overlayType={overlayType}
                resourceStore={collectionStore.resourceStore}
                securable={securable}
            />
            <Divider />
            <List
                actions={listActions}
                adapters={mediaListAdapters}
                itemActionsProvider={itemActionsProvider}
                onDeleteError={onDeleteError}
                onItemClick={onMediaNavigate}
                ref={mediaListRef}
                store={mediaListStore}
            />
        </MultiMediaDropzone>
    );
}, {
    defaultProps: {
        hideUploadAction: false,
        overlayType: 'overlay',
    },
    setup(self) {
        self.handleCollectionNavigate = (collectionId?: string | null | undefined | number) => {
            self.props.onCollectionNavigate(collectionId);
        };

        self.handleUpload = action((media: Array<Record<string, any>>) => {
            const {mediaListStore} = self.props;

            mediaListStore.reload();

            when(
                () => !mediaListStore.loading,
                (): void => media.forEach((mediaItem) => mediaListStore.select(mediaItem))
            );
        });

        self.handleUploadError = action((errorResponses: Array<Record<string, any>>) => {
            const {mediaListStore, onUploadError} = self.props;

            if (onUploadError) {
                onUploadError(errorResponses);
            }

            mediaListStore.reload();
        });

        self.handleDeleteDependantResourcesCancel = () => {
            const {mediaListStore} = self.props;

            mediaListStore.reload();
        };
    },
    methods: {
        getPermissions(): Permissions {
            const {locked, permissions} = this.props.collectionStore;
            const {addable, deletable, editable, securable} = MediaCollection;

            return {
                addable: !locked && (permissions.add ?? addable),
                deletable: !locked && (permissions.delete ?? deletable),
                editable: !locked && (permissions.edit ?? editable),
                securable: !locked && (permissions.security ?? securable),
            };
        },
    },
    statics: {
        addable: true as boolean,
        deletable: true as boolean,
        editable: true as boolean,
        securable: true as boolean,
    },
});

export default MediaCollection;
