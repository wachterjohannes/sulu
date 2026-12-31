import React from 'react';
import {action, autorun, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {List, ListStore, SingleListOverlay, withToolbar} from 'sulu-admin-bundle/containers';
import {translate} from 'sulu-admin-bundle/utils';
import MediaCollection from '../../containers/MediaCollection';
import CollectionStore from '../../stores/CollectionStore';
import mediaOverviewStyles from './mediaOverview.scss';
import type {ViewProps} from 'sulu-admin-bundle/containers';
import type {ItemActionsProvider} from 'sulu-admin-bundle/containers/List/types';
import type {ToolbarConfig, ToolbarItemConfig} from 'sulu-admin-bundle/containers/Toolbar/types';
import type {IObservableValue} from 'mobx';
import type {ComponentRef} from 'react';

const COLLECTION_ROUTE = 'sulu_media.overview';
const MEDIA_ROUTE = 'sulu_media.form.details';

const COLLECTIONS_RESOURCE_KEY = 'collections';
const MEDIA_RESOURCE_KEY = 'media';

const USER_SETTINGS_KEY = 'media_overview';

interface MediaOverviewSelf {
    collectionPage: IObservableValue<number | undefined>,
    mediaPage: IObservableValue<number | undefined>,
    locale: IObservableValue<string>,
    collectionId: IObservableValue<number | null | undefined | string>,
    errors: Array<string>,
    mediaListStore: ListStore,
    collectionListStore: ListStore,
    collectionStore: CollectionStore,
    mediaList: ComponentRef<typeof List> | null | undefined,
    showMediaMoveOverlay: boolean,
    showMediaUploadOverlay: boolean,
    mediaMoving: boolean,
    disposer: () => void,
    createCollectionStore: () => void,
    setCollectionStore(collectionStore: CollectionStore): void,
    createCollectionListStore: () => void,
    createMediaListStore(): void,
    clearLists(): void,
    handleCollectionNavigate: (collectionId?: string | null | undefined | number) => void,
    handleUploadError: (errors: Array<Record<string, any>>) => void,
    handleUploadOverlayOpen: () => void,
    handleUploadOverlayClose: () => void,
    handleMediaNavigate: (mediaId: string | number) => void,
    getDownloadItemActions: ItemActionsProvider,
    setMediaListRef: (mediaList?: ComponentRef<typeof List> | null | undefined) => void,
    handleMoveMediaOverlayClose: () => void,
    handleMoveMediaOverlayConfirm: (collection: Record<string, any>) => void,
    handleDeleteError: (error?: Record<string, any>) => void,
}

const MediaOverview = extendable(function MediaOverview(props: ViewProps, self: MediaOverviewSelf) {
    return (
        <>
            <MediaCollection
                className={mediaOverviewStyles.mediaCollection}
                collectionListStore={self.collectionListStore}
                collectionStore={self.collectionStore}
                hideUploadAction={true}
                itemActionsProvider={self.getDownloadItemActions}
                locale={self.locale}
                mediaListAdapters={['media_card_overview', 'table']}
                mediaListRef={self.setMediaListRef}
                mediaListStore={self.mediaListStore}
                onCollectionNavigate={self.handleCollectionNavigate}
                onDeleteError={self.handleDeleteError}
                onMediaNavigate={self.handleMediaNavigate}
                onUploadError={self.handleUploadError}
                onUploadOverlayClose={self.handleUploadOverlayClose}
                onUploadOverlayOpen={self.handleUploadOverlayOpen}
                uploadOverlayOpen={self.showMediaUploadOverlay}
            />
            <SingleListOverlay
                adapter="column_list"
                clearSelectionOnClose={true}
                confirmLoading={self.mediaMoving}
                disabledIds={self.collectionStore.id ? [self.collectionStore.id] : []}
                itemDisabledCondition="!!locked"
                listKey={COLLECTIONS_RESOURCE_KEY}
                locale={self.locale}
                onClose={self.handleMoveMediaOverlayClose}
                onConfirm={self.handleMoveMediaOverlayConfirm}
                open={self.showMediaMoveOverlay}
                resourceKey={COLLECTIONS_RESOURCE_KEY}
                title={translate('sulu_media.move_media')}
            />
        </>
    );
}, {
    setup(self) {
        self.errors = [];

        self.collectionPage = observable.box();

        self.mediaPage = observable.box();

        self.locale = observable.box() as IObservableValue<string>;

        self.collectionId = observable.box();

        self.createCollectionStore = () => {
            self.setCollectionStore(new CollectionStore(self.collectionId.get(), self.locale));
        };

        self.createCollectionListStore = () => {
            self.collectionListStore = new ListStore(
                COLLECTIONS_RESOURCE_KEY,
                COLLECTIONS_RESOURCE_KEY,
                USER_SETTINGS_KEY,
                {
                    page: self.collectionPage,
                    locale: self.locale,
                    parentId: self.collectionId,
                }
            );

            self.collectionListStore.sort('title', 'asc');
        };

        self.handleCollectionNavigate = action((collectionId?: string | null | undefined | number) => {
            self.clearLists();
            self.mediaPage.set(1);
            self.collectionPage.set(1);
            self.collectionId.set(collectionId);
        });

        self.handleUploadError = action((errors: Array<Record<string, any>>) => {
            if (errors.length === 1) {
                self.errors.push(errors[0].detail || errors[0].title || translate('sulu_media.upload_server_error'));
            } else {
                self.errors.push(translate('sulu_media.upload_server_error'));
            }
        });

        self.handleUploadOverlayOpen = action(() => {
            self.showMediaUploadOverlay = true;
        });

        self.handleUploadOverlayClose = action(() => {
            self.showMediaUploadOverlay = false;
        });

        self.handleMediaNavigate = (mediaId: string | number) => {
            const {router} = self.props;
            router.navigate(
                MEDIA_ROUTE,
                {
                    id: mediaId,
                    locale: self.locale.get(),
                }
            );
        };

        self.getDownloadItemActions = (item?: Record<string, any> | null | undefined) => {
            const url = item?.adminUrl || item?.url;

            return [
                {
                    disabled: !!item && !url,
                    icon: 'su-download',
                    onClick: () => {
                        if (!url) {
                            return;
                        }

                        const link = document.createElement('a');
                        link.href = window.location.origin + url + (url.includes('?') ? '&' : '?') + 'inline=0';
                        link.download = '';
                        link.click();
                    },
                },
            ];
        };

        self.setMediaListRef = (mediaList?: ComponentRef<typeof List> | null | undefined) => {
            self.mediaList = mediaList;
        };

        self.handleMoveMediaOverlayClose = action(() => {
            self.showMediaMoveOverlay = false;
        });

        self.handleMoveMediaOverlayConfirm = action((collection: Record<string, any>) => {
            self.mediaMoving = true;

            self.mediaListStore.moveSelection(collection.id).then(action(() => {
                self.collectionListStore.reload();
                self.showMediaMoveOverlay = false;
                self.mediaMoving = false;
                self.mediaListStore.clearSelection();
            }));
        });

        self.handleDeleteError = action((error?: Record<string, any>): void => {
            const message = error?.detail || error?.title || translate('sulu_admin.unexpected_delete_server_error');

            self.errors.push(message);
        });

        const {router} = self.props;

        self.mediaPage.set(1);

        router.bind('collectionPage', self.collectionPage, 1);
        router.bind('mediaPage', self.mediaPage, 1);
        router.bind('locale', self.locale);
        router.bind('id', self.collectionId);

        self.disposer = autorun(self.createCollectionStore);

        self.createCollectionListStore();
        self.createMediaListStore();

        router.bind('search', self.mediaListStore.searchTerm);
        router.bind('collectionLimit', self.collectionListStore.limit, 10);
        router.bind('mediaFilter', self.mediaListStore.filterOptions, {});
        router.bind('mediaLimit', self.mediaListStore.limit, 10);
        router.bind('mediaSortColumn', self.mediaListStore.sortColumn);
        router.bind('mediaSortOrder', self.mediaListStore.sortOrder);
    },
    methods: {
        showMediaMoveOverlay: false,

        showMediaUploadOverlay: false,

        mediaMoving: false,

        componentWillUnmount() {
            this.mediaListStore.destroy();
            this.collectionListStore.destroy();
            this.collectionStore.destroy();
            this.disposer();
        },

        setCollectionStore(collectionStore: CollectionStore) {
            if (this.collectionStore) {
                this.collectionStore.destroy();
            }

            this.collectionStore = collectionStore;
        },

        createMediaListStore() {
            const options: Record<string, any> = {};

            options.fields = [
                'id',
                'type',
                'name',
                'size',
                'title',
                'mimeType',
                'subVersion',
                'thumbnails',
            ].join(',');

            this.mediaListStore = new ListStore(
                MEDIA_RESOURCE_KEY,
                MEDIA_RESOURCE_KEY,
                USER_SETTINGS_KEY,
                {
                    page: this.mediaPage,
                    locale: this.locale,
                    collection: this.collectionId,
                },
                options
            );
        },

        clearLists() {
            this.mediaListStore.clear();
            this.mediaListStore.clearSelection();
            this.collectionListStore.clear();
            this.collectionListStore.clearSelection();
        },
    },
    statics: {
        remountViewOnLogin: true,
        getDerivedRouteAttributes() {
            return {
                collectionLimit: ListStore.getLimitSetting(COLLECTIONS_RESOURCE_KEY, USER_SETTINGS_KEY),
                mediaFilter: ListStore.getFilterSetting(MEDIA_RESOURCE_KEY, USER_SETTINGS_KEY),
                mediaLimit: ListStore.getLimitSetting(MEDIA_RESOURCE_KEY, USER_SETTINGS_KEY),
                mediaSortColumn: ListStore.getSortColumnSetting(MEDIA_RESOURCE_KEY, USER_SETTINGS_KEY),
                mediaSortOrder: ListStore.getSortOrderSetting(MEDIA_RESOURCE_KEY, USER_SETTINGS_KEY),
            };
        },
    },
});

decorate(MediaOverview, {
    errors: observable,
    mediaListStore: observable,
    collectionListStore: observable,
    collectionStore: observable,
    showMediaMoveOverlay: observable,
    showMediaUploadOverlay: observable,
    mediaMoving: observable,
    setCollectionStore: action,
});

export default withToolbar(MediaOverview, function(this: MediaOverviewSelf & {props: ViewProps}): ToolbarConfig {
    const errors = this.errors;
    const router = this.props.router;
    const loading = this.collectionListStore.loading || this.mediaListStore.loading;

    const {
        route: {
            options: {
                locales,
                permissions: {
                    add: routeAddPermission,
                    delete: routeDeletePermission,
                    edit: routeEditPermission,
                },
            },
        },
    } = this.props.router;

    const locale = locales
        ? {
            value: this.locale.get(),
            onChange: action((locale) => {
                this.locale.set(locale);
            }),
            options: locales.map((locale) => ({
                value: locale,
                label: locale,
            })),
        }
        : undefined;

    const items: Array<ToolbarItemConfig<any>> = [];

    const {
        permissions: collectionPermissions = {},
        loading: collectionLoading,
        locked: collectionLocked,
    } = this.collectionStore;

    const addPermission = collectionPermissions.add !== undefined ? collectionPermissions.add : routeAddPermission;
    const deletePermission = collectionPermissions.delete !== undefined
        ? collectionPermissions.delete
        : routeDeletePermission;
    const editPermission = collectionPermissions.edit !== undefined ? collectionPermissions.edit : routeEditPermission;

    if (!collectionLocked && addPermission) {
        items.push({
            disabled: collectionLoading,
            icon: 'su-upload',
            label: translate('sulu_media.upload_file'),
            onClick: action(() => {
                this.showMediaUploadOverlay = true;
            }),
            type: 'button',
        });
    }

    if (deletePermission) {
        items.push({
            disabled: this.mediaListStore.selectionIds.length === 0,
            icon: 'su-trash-alt',
            label: translate('sulu_admin.delete_selected'),
            loading: this.mediaListStore.deletingSelection,
            onClick: () => {
                this.mediaList?.requestSelectionDelete();
            },
            type: 'button',
        });
    }

    if (!collectionLocked && editPermission) {
        items.push({
            disabled: this.mediaListStore.selectionIds.length === 0,
            icon: 'su-arrows-alt',
            label: translate('sulu_admin.move_selected'),
            onClick: action(() => {
                this.showMediaMoveOverlay = true;
            }),
            type: 'button',
        });
    }

    return {
        locale,
        disableAll: loading,
        backButton: this.collectionId.get()
            ? {
                onClick: () => {
                    this.clearLists();
                    router.restore(
                        COLLECTION_ROUTE,
                        {
                            id: this.collectionStore.parentId,
                            locale: this.locale.get(),
                            collectionPage: '1',
                        }
                    );
                },
            }
            : undefined,
        items,
        errors,
    };
});
