import React from 'react';
import {action, computed, decorate, get, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {List, ListStore, SingleListOverlay} from 'sulu-admin-bundle/containers';
import {ResourceStore} from 'sulu-admin-bundle/stores';
import {translate} from 'sulu-admin-bundle/utils';
import {Button, ButtonGroup, Dialog, DropdownButton} from 'sulu-admin-bundle/components';
import DeleteDependantResourcesDialog from 'sulu-admin-bundle/containers/DeleteDependantResourcesDialog';
import {ERROR_CODE_DEPENDANT_RESOURCES_FOUND} from 'sulu-admin-bundle/constants';
import CollectionFormOverlay from './CollectionFormOverlay';
import CollectionBreadcrumb from './CollectionBreadcrumb';
import PermissionFormOverlay from './PermissionFormOverlay';
import collectionSectionStyles from './collectionSection.scss';
import type {OperationType, OverlayType} from './types';
import type {IObservableValue} from 'mobx';
import type {ReactNode} from 'react';
import type {DependantResourcesData} from 'sulu-admin-bundle/types';

const COLLECTIONS_RESOURCE_KEY = 'collections';

type Props = {
    addable: boolean,
    deletable: boolean,
    editable: boolean,
    listStore: ListStore,
    locale: IObservableValue<string>,
    onCollectionNavigate: (collectionId?: string | null | undefined | number) => void,
    onDeleteDependantResourcesCancel?: () => void,
    onDeleteError?: (error?: Record<string, any>) => void,
    overlayType: OverlayType,
    resourceStore: ResourceStore,
    securable: boolean,
};

interface CollectionSectionSelf {
    openedCollectionOperationOverlayType: OperationType,
    movingRestrictedTargetCollection: Record<string, any> | null | undefined,
    dependantResourcesData: DependantResourcesData | null | undefined,
    openCollectionOperationOverlay(operationType: OperationType): void,
    closeCollectionOperationOverlay(): void,
    readonly collectionId: number | null | undefined | string,
    readonly hasChildren: boolean | null | undefined,
    readonly resourceStoreByOperationType: ResourceStore,
    handleCollectionClick: (collectionId: string | number) => void,
    handleBreadcrumbNavigate: (collectionId?: string | number) => void,
    handleAddCollectionClick: () => void,
    handleEditCollectionClick: () => void,
    handleRemoveCollectionClick: () => void,
    handleMoveCollectionClick: () => void,
    handlePermissionCollectionClick: () => void,
    handleCollectionOverlayConfirm: (resourceStore: ResourceStore) => void,
    handleSaveResponse: (resourceStore: ResourceStore) => void,
    handleCollectionOverlayClose: () => void,
    handlePermissionOverlayClose: () => void,
    handlePermissionOverlayConfirm: () => void,
    handleRemoveCollectionConfirm: () => void,
    delete: () => void,
    handleRemoveCollectionCancel: () => void,
    handleMoveCollectionConfirm: (collection: Record<string, any>) => void,
    handleMovePermissionWarningConfirm: () => void,
    handleMovePermissionWarningCancel: () => void,
    moveCollection: (collection: Record<string, any>) => void,
    handleMoveCollectionClose: () => void,
    handleDeleteDependantResourcesDialogFinish: () => void,
    handleDeleteDependantResourcesDialogCancel: () => void,
    closeDeleteDependantResourcesDialog: () => void,
    readonly deleteDependantResourcesDialogRequestOptions: {locale?: string},
    renderDeleteDependantResourcesDialog(): ReactNode,
}

const CollectionSection = extendable(function CollectionSection(props: Props, self: CollectionSectionSelf) {
    const {
        addable,
        deletable,
        editable,
        listStore,
        locale,
        overlayType,
        resourceStore,
        securable,
    } = props;

    const operationType = self.openedCollectionOperationOverlayType;

    return (
        <div>
            {!resourceStore.loading &&
                <div className={collectionSectionStyles.collectionSection}>
                    <div className={collectionSectionStyles.left}>
                        <CollectionBreadcrumb
                            onNavigate={self.handleBreadcrumbNavigate}
                            resourceStore={resourceStore}
                        />
                    </div>

                    <div className={collectionSectionStyles.right}>
                        <ButtonGroup>
                            {addable &&
                                <Button icon="su-plus" onClick={self.handleAddCollectionClick}>
                                    {translate('sulu_media.add_collection')}
                                </Button>
                            }
                            {!!resourceStore.id && (editable || deletable || editable || securable) &&
                                <DropdownButton icon="su-cog">
                                    {editable &&
                                        <DropdownButton.Item onClick={self.handleEditCollectionClick}>
                                            {translate('sulu_admin.edit')}
                                        </DropdownButton.Item>
                                    }
                                    {deletable &&
                                        <DropdownButton.Item onClick={self.handleRemoveCollectionClick}>
                                            {translate('sulu_admin.delete')}
                                        </DropdownButton.Item>
                                    }
                                    {editable &&
                                        <DropdownButton.Item onClick={self.handleMoveCollectionClick}>
                                            {translate('sulu_admin.move')}
                                        </DropdownButton.Item>
                                    }
                                    {securable &&
                                        <DropdownButton.Item onClick={self.handlePermissionCollectionClick}>
                                            {translate('sulu_security.permissions')}
                                        </DropdownButton.Item>
                                    }
                                </DropdownButton>
                            }
                        </ButtonGroup>
                    </div>
                </div>
            }
            <List
                adapters={['folder']}
                onItemClick={self.handleCollectionClick}
                searchable={false}
                store={listStore}
            />
            <CollectionFormOverlay
                onClose={self.handleCollectionOverlayClose}
                onConfirm={self.handleCollectionOverlayConfirm}
                operationType={operationType}
                overlayType={overlayType}
                resourceStore={self.resourceStoreByOperationType}
            />
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmLoading={resourceStore.deleting}
                confirmText={translate('sulu_admin.ok')}
                onCancel={self.handleRemoveCollectionCancel}
                onConfirm={self.handleRemoveCollectionConfirm}
                open={operationType === 'remove'}
                title={translate('sulu_media.remove_collection')}
            >
                {translate('sulu_media.remove_collection_warning')}
            </Dialog>
            {self.renderDeleteDependantResourcesDialog()}
            <PermissionFormOverlay
                collectionId={self.collectionId}
                hasChildren={self.hasChildren}
                onClose={self.handlePermissionOverlayClose}
                onConfirm={self.handlePermissionOverlayConfirm}
                open={operationType === 'permissions'}
            />
            <SingleListOverlay
                adapter="column_list"
                allowActivateForDisabledItems={false}
                clearSelectionOnClose={true}
                confirmLoading={resourceStore.moving}
                disabledIds={resourceStore.id ? [resourceStore.id] : []}
                itemDisabledCondition="!!locked"
                listKey={COLLECTIONS_RESOURCE_KEY}
                locale={locale}
                onClose={self.handleMoveCollectionClose}
                onConfirm={self.handleMoveCollectionConfirm}
                open={operationType === 'move'}
                options={{includeRoot: true}}
                reloadOnOpen={true}
                resourceKey={COLLECTIONS_RESOURCE_KEY}
                title={translate('sulu_media.move_collection')}
            />
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmText={translate('sulu_admin.confirm')}
                onCancel={self.handleMovePermissionWarningCancel}
                onConfirm={self.handleMovePermissionWarningConfirm}
                open={!!self.movingRestrictedTargetCollection}
                title={translate('sulu_security.move_permission_title')}
            >
                {translate('sulu_security.move_permission_warning')}
            </Dialog>
        </div>
    );
}, {
    setup(self) {
        self.handleCollectionClick = (collectionId: string | number) => {
            self.props.onCollectionNavigate(collectionId);
        };

        self.handleBreadcrumbNavigate = (collectionId?: string | number) => {
            self.props.onCollectionNavigate(collectionId);
        };

        self.handleAddCollectionClick = () => {
            self.openCollectionOperationOverlay('create');
        };

        self.handleEditCollectionClick = () => {
            self.openCollectionOperationOverlay('update');
        };

        self.handleRemoveCollectionClick = () => {
            self.openCollectionOperationOverlay('remove');
        };

        self.handleMoveCollectionClick = () => {
            self.openCollectionOperationOverlay('move');
        };

        self.handlePermissionCollectionClick = () => {
            self.openCollectionOperationOverlay('permissions');
        };

        self.handleCollectionOverlayConfirm = (resourceStore: ResourceStore) => {
            const options = {
                breadcrumb: true,
            };

            resourceStore.save(options)
                .then(() => self.handleSaveResponse(resourceStore));
        };

        self.handleSaveResponse = (resourceStore: ResourceStore) => {
            const openedCollectionOperationOverlayType = self.openedCollectionOperationOverlayType;
            self.closeCollectionOperationOverlay();

            if (openedCollectionOperationOverlayType === 'update') {
                self.props.resourceStore.setMultiple(resourceStore.data);
            } else {
                self.props.onCollectionNavigate(resourceStore.id);
            }

            resourceStore.destroy();
        };

        self.handleCollectionOverlayClose = () => {
            self.closeCollectionOperationOverlay();
        };

        self.handlePermissionOverlayClose = () => {
            self.closeCollectionOperationOverlay();
        };

        self.handlePermissionOverlayConfirm = () => {
            const {resourceStore} = self.props;
            resourceStore.reload();
            self.closeCollectionOperationOverlay();
        };

        self.handleRemoveCollectionConfirm = () => {
            self.delete();
        };

        self.delete = () => {
            const {onDeleteError, resourceStore} = self.props;
            const {data} = resourceStore;

            const parentCollectionId = data._embedded && data._embedded.parent && data._embedded.parent.id
                ? data._embedded.parent.id
                : undefined;

            resourceStore.delete()
                .then(() => {
                    self.closeCollectionOperationOverlay();
                    self.closeDeleteDependantResourcesDialog();

                    self.props.onCollectionNavigate(parentCollectionId);
                })
                .catch((response) => {
                    self.closeCollectionOperationOverlay();

                    response.json()
                        .then(action((data) => {
                            if (response.status === 409 && data.code === ERROR_CODE_DEPENDANT_RESOURCES_FOUND) {
                                self.dependantResourcesData = {
                                    dependantResourceBatches: data.dependantResourceBatches,
                                    dependantResourcesCount: data.dependantResourcesCount,
                                    detail: data.detail,
                                    title: data.title,
                                };

                                return;
                            }

                            if (onDeleteError) {
                                onDeleteError(data);
                            }
                        }));
                });
        };

        self.handleRemoveCollectionCancel = () => {
            self.closeCollectionOperationOverlay();
        };

        self.handleMoveCollectionConfirm = action((collection: Record<string, any>) => {
            const {resourceStore} = self.props;
            if (!resourceStore.data._hasPermissions && !collection._hasPermissions) {
                self.moveCollection(collection);
            } else {
                self.movingRestrictedTargetCollection = collection;
            }
        });

        self.handleMovePermissionWarningConfirm = action(() => {
            if (self.movingRestrictedTargetCollection) {
                self.moveCollection(self.movingRestrictedTargetCollection);
            }

            self.movingRestrictedTargetCollection = undefined;
        });

        self.handleMovePermissionWarningCancel = action(() => {
            self.movingRestrictedTargetCollection = undefined;
        });

        self.moveCollection = (collection: Record<string, any>) => {
            const {resourceStore} = self.props;
            resourceStore.move(collection.id).then(() => {
                resourceStore.reload();
                self.closeCollectionOperationOverlay();
            });
        };

        self.handleMoveCollectionClose = () => {
            self.closeCollectionOperationOverlay();
        };

        self.handleDeleteDependantResourcesDialogFinish = () => {
            self.delete();
        };

        self.handleDeleteDependantResourcesDialogCancel = () => {
            const {listStore, onDeleteDependantResourcesCancel} = self.props;

            self.closeDeleteDependantResourcesDialog();

            // dependant resources might be deleted already
            listStore.reload();

            if (onDeleteDependantResourcesCancel) {
                onDeleteDependantResourcesCancel();
            }
        };

        self.closeDeleteDependantResourcesDialog = action(() => {
            self.dependantResourcesData = undefined;
        });
    },
    methods: {
        openCollectionOperationOverlay(operationType: OperationType) {
            this.openedCollectionOperationOverlayType = operationType;
        },

        closeCollectionOperationOverlay() {
            this.openedCollectionOperationOverlayType = null;
        },

        get collectionId(): number | null | undefined | string {
            const {resourceStore} = this.props;
            return resourceStore.id;
        },

        get hasChildren(): boolean | null | undefined {
            const {resourceStore} = this.props;
            return get(resourceStore.data, 'hasChildren');
        },

        get resourceStoreByOperationType(): ResourceStore {
            const {resourceStore, locale} = this.props;
            const {data} = resourceStore;

            if (this.openedCollectionOperationOverlayType === 'update') {
                return resourceStore.clone();
            }

            const newResourceStore = new ResourceStore(
                COLLECTIONS_RESOURCE_KEY,
                null,
                {
                    locale,
                },
                {
                    depth: 1,
                    breadcrumb: true,
                    parent: data.parent,
                }
            );

            if (this.collectionId && this.openedCollectionOperationOverlayType === 'create') {
                newResourceStore.set('parent', this.collectionId);
            }

            return newResourceStore;
        },

        get deleteDependantResourcesDialogRequestOptions(): {locale?: string} {
            const {locale} = this.props;

            if (locale) {
                return {
                    locale: locale.get(),
                };
            }

            return {};
        },

        renderDeleteDependantResourcesDialog() {
            if (!this.dependantResourcesData) {
                return null;
            }

            return (
                <DeleteDependantResourcesDialog
                    dependantResourcesData={this.dependantResourcesData}
                    onCancel={this.handleDeleteDependantResourcesDialogCancel}
                    onFinish={this.handleDeleteDependantResourcesDialogFinish}
                    requestOptions={this.deleteDependantResourcesDialogRequestOptions}
                />
            );
        },
    },
});

decorate(CollectionSection, {
    openedCollectionOperationOverlayType: observable,
    movingRestrictedTargetCollection: observable,
    dependantResourcesData: observable,
    openCollectionOperationOverlay: action,
    closeCollectionOperationOverlay: action,
    collectionId: computed,
    hasChildren: computed,
    resourceStoreByOperationType: computed,
    deleteDependantResourcesDialogRequestOptions: computed,
});

export default CollectionSection;
