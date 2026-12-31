import {action, computed, decorate, intercept, observable} from 'mobx';
import React, {Fragment} from 'react';
import equal from 'fast-deep-equal';
import classNames from 'classnames';
import jexl from 'jexl';
import {extendable} from '../../compat/extendable';
import ArrowMenu from '../../components/ArrowMenu';
import Button from '../../components/Button';
import Dialog from '../../components/Dialog';
import Loader from '../../components/Loader';
import userStore from '../../stores/userStore';
import SingleListOverlay from '../SingleListOverlay';
import {translate} from '../../utils';
import DeleteReferencedResourceDialog from '../DeleteReferencedResourceDialog';
import DeleteDependantResourcesDialog from '../DeleteDependantResourcesDialog';
import {ERROR_CODE_DEPENDANT_RESOURCES_FOUND, ERROR_CODE_REFERENCING_RESOURCES_FOUND} from '../../constants';
import Hint from '../../components/Hint';
import ListStore from './stores/ListStore';
import listAdapterRegistry from './registries/listAdapterRegistry';
import AdapterSwitch from './AdapterSwitch';
import Search from './Search';
import listStyles from './list.scss';
import ColumnOptionsOverlay from './ColumnOptionsOverlay';
import FieldFilter from './FieldFilter';
import type {
    ActionConfig,
    AdapterOptions,
    ItemActionsProvider,
    ResolveCopyArgument,
    ResolveDeleteArgument,
    ResolveMoveArgument,
    ResolveOrderArgument,
    Schema,
    SortOrder,
} from './types';
import type {ListAdapter} from './adapters/AbstractAdapter';
import type {ReactNode} from 'react';
import type {IValueWillChange} from 'mobx';
import type {ReferencingResourcesData, DependantResourcesData} from '../../types';

type Props = {
    actions: Array<ActionConfig>,
    adapterOptions?: {[adapterKey: string]: AdapterOptions},
    adapters: Array<string>,
    allowActivateForDisabledItems: boolean,
    copyable: boolean,
    deletable: boolean,
    disabled: boolean,
    disabledIds: Array<string | number>,
    filterable: boolean,
    header?: ReactNode,
    itemActionsProvider?: ItemActionsProvider,
    itemDisabledCondition?: string | null | undefined,
    movable: boolean,
    onCopyError?: (error?: Record<string, any>) => void,
    onCopyFinished?: (response: Record<string, any>) => void,
    onDeleteError?: (error?: Record<string, any>) => void,
    onItemAdd?: (id?: string | null | undefined | number) => void,
    onItemClick?: (itemId: string | number) => void,
    orderable: boolean,
    paginated: boolean,
    searchable: boolean,
    selectable: boolean,
    showColumnOptions: boolean,
    store: ListStore,
    toolbarClassName?: string,
};

const USER_SETTING_PREFIX = 'sulu_admin.list';
const USER_SETTING_ADAPTER = 'adapter';

interface ListSelf {
    currentAdapterKey: string,
    showCopyOverlay: boolean,
    showDeleteDialog: boolean,
    showMoveOverlay: boolean,
    showDeleteSelectionDialog: boolean,
    allowConflictDeletion: boolean,
    showOrderDialog: boolean,
    adapterOptionsOpen: boolean,
    columnOptionsOpen: boolean,
    referencingResourcesData: (ReferencingResourcesData | Array<ReferencingResourcesData>) | null | undefined,
    dependantResourcesData: DependantResourcesData | null | undefined,
    movingRestrictedTarget: Record<string, any> | null | undefined,
    resolveCopy: ((arg0: ResolveCopyArgument) => void) | null | undefined,
    resolveDelete: ((arg0: ResolveDeleteArgument) => void) | null | undefined,
    resolveMove: ((arg0: ResolveMoveArgument) => void) | null | undefined,
    resolveOrder: ((arg0: ResolveOrderArgument) => void) | null | undefined,
    moveId: string | null | undefined | number,
    adapterDisposer: () => void,
    readonly currentAdapter: ListAdapter,
    readonly currentAdapterOptions: Record<string, any>,
    readonly disabledIds: Array<string | number>,
    readonly showColumnOptions: boolean,
    validateAdapters(): void,
    setCurrentAdapterKey: (adapter: string) => void,
    requestSelectionDelete: (allowConflictDeletion?: boolean) => void,
    handleSelectionDeleteDialogConfirmClick: () => void,
    deleteSelection: (options?: Record<string, any>) => void,
    handleSelectionDeleteDialogCancelClick: () => void,
    handleRequestItemDelete: (id: string | number) => Promise<ResolveDeleteArgument>,
    closeAllDialogs: () => void,
    handleDeleteResponseError: (response: Record<string, any>) => void,
    showReferencingResourcesDialog: (
        referencingResourcesData: ReferencingResourcesData | Array<ReferencingResourcesData>,
        forceDelete: () => void
    ) => void,
    handleDeleteError: (status: number, data: Record<string, any>) => void,
    handleDeleteDialogConfirmClick: () => void,
    handleDeleteDialogCancelClick: () => void,
    handleRequestItemMove: (id: string | number) => Promise<ResolveMoveArgument>,
    handleMoveOverlayConfirmClick: (parent: Record<string, any>) => void,
    handleMoveOverlayClose: () => void,
    handleMovePermissionWarningConfirm: () => void,
    handleMovePermissionWarningCancel: () => void,
    handleRequestItemCopy: (id: string | number) => Promise<ResolveCopyArgument>,
    handleCopyResponseError: (response: Record<string, any>) => void,
    handleCopyOverlayConfirmClick: (parent: Record<string, any>) => void,
    handleCopyOverlayClose: () => void,
    handleRequestItemOrder: (id: string | number, position: number) => Promise<ResolveOrderArgument>,
    handleOrderDialogConfirmClick: () => void,
    handleOrderDialogCancelClick: () => void,
    handlePageChange: (page: number) => void,
    handleLimitChange: (limit: number) => void,
    handleSort: (column: string, order: SortOrder) => void,
    handleSearch: (search?: string | null | undefined) => void,
    handleFilterChange: (filter: {[key: string]: unknown}) => void,
    handleItemSelectionChange: (id: string | number, selected?: boolean) => void,
    handleAllSelectionChange: (selected?: boolean) => void,
    handleAdapterChange: (adapter: string) => void,
    handleItemActivate: (id?: string | null | undefined | number) => void,
    handleItemDeactivate: (id: string | number) => void,
    handleAdapterOptionsButtonClick: () => void,
    handleAdapterOptionsClose: () => void,
    handleColumnOptionsOpen: () => void,
    handleColumnOptionsClose: () => void,
    handleColumnOptionsChange: (schema: Schema) => void,
    renderDeleteReferencedResourceDialog(): ReactNode,
    readonly deleteDependantResourcesDialogRequestOptions: Record<string, any>,
    renderDeleteDependantResourcesDialog(): ReactNode,
}

const List = extendable(function List(props: Props, self: ListSelf) {
    const {
        actions,
        adapters,
        copyable,
        deletable,
        disabled,
        header,
        itemActionsProvider,
        movable,
        onItemClick,
        onItemAdd,
        paginated,
        orderable,
        adapterOptions,
        selectable,
        store,
        toolbarClassName,
    } = props;

    const {
        filterableFields,
        loading,
        schemaLoading,
        userSchema,
    } = store;

    const Adapter = self.currentAdapter;

    const listClass = classNames(
        listStyles.list,
        {
            [listStyles.disabled]: disabled,
        }
    );

    const toolbarClass = classNames(
        listStyles.toolbar,
        toolbarClassName
    );

    const searchable = props.searchable && Adapter.searchable;
    const filterable = props.filterable && filterableFields && Object.keys(filterableFields).length > 0;

    const hasToolbar = searchable || filterable || actions.length || self.showColumnOptions || adapters.length > 1;

    if (store.forbidden) {
        return <Hint icon="su-lock" title={translate('sulu_admin.no_permissions')} />;
    }

    return (
        <div className={listStyles.listContainer}>
            {header}
            {!schemaLoading && hasToolbar &&
                <div className={toolbarClass}>
                    <div className={listStyles.toolbarLeft}>
                        {searchable &&
                            <Search onSearch={self.handleSearch} value={store.searchTerm.get()} />
                        }
                        {filterable &&
                            <FieldFilter
                                fields={filterableFields || {}}
                                onChange={self.handleFilterChange}
                                value={store.filterOptions.get()}
                            />
                        }
                    </div>
                    <div className={listStyles.toolbarRight}>
                        {actions.map((action, index) => {
                            const handleClick = action.onClick;

                            return (
                                <Button
                                    disabled={action.disabled}
                                    icon={action.icon}
                                    key={index}
                                    onClick={handleClick}
                                    skin="icon"
                                >
                                    {action.label}
                                </Button>
                            );
                        })}
                        {self.showColumnOptions &&
                            <Fragment>
                                <ArrowMenu
                                    anchorElement={
                                        <div>
                                            <Button
                                                icon="su-sort"
                                                onClick={self.handleAdapterOptionsButtonClick}
                                                showDropdownIcon={true}
                                                skin="icon"
                                            />
                                        </div>
                                    }
                                    onClose={self.handleAdapterOptionsClose}
                                    open={self.adapterOptionsOpen}
                                >
                                    <ArrowMenu.Section>
                                        <ArrowMenu.Action onClick={self.handleColumnOptionsOpen}>
                                            {translate('sulu_admin.column_options')}
                                        </ArrowMenu.Action>
                                    </ArrowMenu.Section>
                                </ArrowMenu>
                                <ColumnOptionsOverlay
                                    onClose={self.handleColumnOptionsClose}
                                    onConfirm={self.handleColumnOptionsChange}
                                    open={self.columnOptionsOpen}
                                    schema={userSchema}
                                />
                            </Fragment>
                        }
                        <AdapterSwitch
                            adapters={adapters}
                            currentAdapter={self.currentAdapterKey}
                            onAdapterChange={self.handleAdapterChange}
                        />
                    </div>
                </div>
            }
            <div className={listClass}>
                {loading && store.pageCount === 0
                    ? <Loader className={listStyles.loader} />
                    : <Adapter
                        active={store.active.get()}
                        activeItems={store.activeItems}
                        adapterOptions={adapterOptions ? adapterOptions[self.currentAdapterKey] : undefined}
                        data={store.data}
                        disabledIds={self.disabledIds}
                        itemActionsProvider={itemActionsProvider}
                        limit={store.limit.get()}
                        loading={loading}
                        onAllSelectionChange={selectable ? self.handleAllSelectionChange : undefined}
                        onItemActivate={self.handleItemActivate}
                        onItemAdd={onItemAdd}
                        onItemClick={onItemClick}
                        onItemDeactivate={self.handleItemDeactivate}
                        onItemSelectionChange={selectable ? self.handleItemSelectionChange : undefined}
                        onLimitChange={self.handleLimitChange}
                        onPageChange={self.handlePageChange}
                        onRequestItemCopy={copyable ? self.handleRequestItemCopy : undefined}
                        onRequestItemDelete={deletable ? self.handleRequestItemDelete : undefined}
                        onRequestItemMove={movable ? self.handleRequestItemMove : undefined}
                        onRequestItemOrder={orderable ? self.handleRequestItemOrder : undefined}
                        onSort={self.handleSort}
                        options={self.currentAdapterOptions}
                        page={store.getPage()}
                        pageCount={store.pageCount}
                        paginated={paginated}
                        schema={store.userSchema}
                        selections={store.selectionIds}
                        sortColumn={store.sortColumn.get()}
                        sortOrder={store.sortOrder.get()}
                    />
                }
            </div>
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmLoading={store.deletingSelection}
                confirmText={translate('sulu_admin.ok')}
                onCancel={self.handleSelectionDeleteDialogCancelClick}
                onConfirm={self.handleSelectionDeleteDialogConfirmClick}
                open={self.showDeleteSelectionDialog}
                title={translate('sulu_admin.delete_warning_title')}
            >
                {translate('sulu_admin.delete_selection_warning_text', {count: store.selections.length})}
            </Dialog>
            {deletable &&
                <Fragment>
                    <Dialog
                        cancelText={translate('sulu_admin.cancel')}
                        confirmLoading={store.deleting}
                        confirmText={translate('sulu_admin.ok')}
                        onCancel={self.handleDeleteDialogCancelClick}
                        onConfirm={self.handleDeleteDialogConfirmClick}
                        open={self.showDeleteDialog}
                        title={translate('sulu_admin.delete_warning_title')}
                    >
                        {translate('sulu_admin.delete_warning_text')}
                    </Dialog>
                    {self.renderDeleteReferencedResourceDialog()}
                    {self.renderDeleteDependantResourcesDialog()}
                </Fragment>
            }
            {movable &&
                <Fragment>
                    <SingleListOverlay
                        adapter={adapters[0]}
                        allowActivateForDisabledItems={false}
                        clearSelectionOnClose={true}
                        confirmLoading={store.movingSelection || store.moving}
                        disabledIds={self.moveId ? [self.moveId] : []}
                        listKey={store.listKey}
                        locale={store.observableOptions.locale}
                        metadataOptions={store.metadataOptions}
                        onClose={self.handleMoveOverlayClose}
                        onConfirm={self.handleMoveOverlayConfirmClick}
                        open={self.showMoveOverlay}
                        options={store.options}
                        reloadOnOpen={true}
                        resourceKey={store.resourceKey}
                        title={translate('sulu_admin.move_copy_overlay_title')}
                    />
                    <Dialog
                        cancelText={translate('sulu_admin.cancel')}
                        confirmText={translate('sulu_admin.confirm')}
                        onCancel={self.handleMovePermissionWarningCancel}
                        onConfirm={self.handleMovePermissionWarningConfirm}
                        open={!!self.movingRestrictedTarget}
                        title={translate('sulu_security.move_permission_title')}
                    >
                        {translate('sulu_security.move_permission_warning')}
                    </Dialog>
                </Fragment>
            }
            {copyable &&
                <SingleListOverlay
                    adapter={adapters[0]}
                    clearSelectionOnClose={true}
                    confirmLoading={store.copying}
                    listKey={store.listKey}
                    locale={store.observableOptions.locale}
                    metadataOptions={store.metadataOptions}
                    onClose={self.handleCopyOverlayClose}
                    onConfirm={self.handleCopyOverlayConfirmClick}
                    open={self.showCopyOverlay}
                    reloadOnOpen={true}
                    resourceKey={store.resourceKey}
                    title={translate('sulu_admin.move_copy_overlay_title')}
                />
            }
            {orderable &&
                <Dialog
                    cancelText={translate('sulu_admin.cancel')}
                    confirmLoading={store.ordering}
                    confirmText={translate('sulu_admin.ok')}
                    onCancel={self.handleOrderDialogCancelClick}
                    onConfirm={self.handleOrderDialogConfirmClick}
                    open={self.showOrderDialog}
                    title={translate('sulu_admin.order_warning_title')}
                >
                    {translate('sulu_admin.order_warning_text')}
                </Dialog>
            }
        </div>
    );
}, {
    defaultProps: {
        actions: [],
        allowActivateForDisabledItems: true,
        copyable: true,
        deletable: true,
        disabled: false,
        disabledIds: [],
        filterable: true,
        movable: true,
        orderable: true,
        paginated: true,
        searchable: true,
        selectable: true,
        showColumnOptions: true,
    },
    setup(self) {
        self.setCurrentAdapterKey = action((adapter: string) => {
            self.currentAdapterKey = adapter;

            if (!(self.props.store.loadingStrategy instanceof self.currentAdapter.LoadingStrategy)) {
                self.props.store.updateLoadingStrategy(
                    new self.currentAdapter.LoadingStrategy({
                        paginated: self.currentAdapter.paginatable && self.props.paginated,
                    })
                );
            }

            if (!(self.props.store.structureStrategy instanceof self.currentAdapter.StructureStrategy)) {
                self.props.store.updateStructureStrategy(new self.currentAdapter.StructureStrategy());
            }
        });

        /** @public */
        self.requestSelectionDelete = action((allowConflictDeletion: boolean = true) => {
            self.showDeleteSelectionDialog = true;
            self.allowConflictDeletion = allowConflictDeletion;
        });

        self.handleSelectionDeleteDialogConfirmClick = action(() => {
            self.deleteSelection();
        });

        self.deleteSelection = (options: Record<string, any> = {}) => {
            self.props.store.deleteSelectionSettled(options)
                .then((errorResponses) => {
                    if (errorResponses.length === 0) {
                        self.closeAllDialogs();

                        return;
                    }

                    return Promise.all(errorResponses.map(
                        (response) => response.json().then((data) => ({data, status: response.status}))
                    )).then((errors) => {
                        const otherError = errors.find(({data, status}) => {
                            return status !== 409 || data.code !== ERROR_CODE_REFERENCING_RESOURCES_FOUND;
                        });

                        if (otherError) {
                            self.handleDeleteError(otherError.status, otherError.data);

                            return;
                        }

                        self.showReferencingResourcesDialog(
                            errors.map(({data}) => ({
                                resource: data.resource,
                                referencingResources: data.referencingResources,
                                referencingResourcesCount: data.referencingResourcesCount,
                            })),
                            () => self.deleteSelection({force: true})
                        );
                    });
                });
        };

        self.handleSelectionDeleteDialogCancelClick = action(() => {
            self.showDeleteSelectionDialog = false;
        });

        self.handleRequestItemDelete = action((id: string | number) => {
            self.showDeleteDialog = true;

            const deletePromise: Promise<ResolveDeleteArgument> = new Promise(
                (resolve) => self.resolveDelete = resolve
            );
            deletePromise.then(action((response) => {
                if (!response.deleted) {
                    self.showDeleteDialog = false;
                    return response;
                }

                self.props.store.delete(id)
                    .then(action(() => {
                        self.showDeleteDialog = false;
                    }))
                    .catch(self.handleDeleteResponseError);

                return response;
            }));

            return deletePromise;
        });

        self.closeAllDialogs = action(() => {
            self.showDeleteDialog = false;
            self.showDeleteSelectionDialog = false;
            self.referencingResourcesData = undefined;
            self.dependantResourcesData = undefined;
        });

        self.handleDeleteResponseError = (response: Record<string, any>) => {
            response.json().then((data) => self.handleDeleteError(response.status, data));
        };

        self.showReferencingResourcesDialog = action((
            referencingResourcesData: ReferencingResourcesData | Array<ReferencingResourcesData>,
            forceDelete: () => void
        ) => {
            self.closeAllDialogs();

            self.referencingResourcesData = referencingResourcesData;

            const promise: Promise<ResolveDeleteArgument> = new Promise(
                (resolve) => self.resolveDelete = resolve
            );

            promise.then(action((response) => {
                if (!response.deleted) {
                    self.closeAllDialogs();

                    return response;
                }

                forceDelete();
            }));
        });

        self.handleDeleteError = action((status: number, data: Record<string, any>) => {
            const {onDeleteError} = self.props;

            self.closeAllDialogs();

            if (status === 409 && data.code === ERROR_CODE_REFERENCING_RESOURCES_FOUND) {
                self.showReferencingResourcesDialog(
                    {
                        resource: data.resource,
                        referencingResources: data.referencingResources,
                        referencingResourcesCount: data.referencingResourcesCount,
                    },
                    () => {
                        self.props.store.delete(data.resource.id, {force: true})
                            .then(self.closeAllDialogs)
                            .catch(self.handleDeleteResponseError);
                    }
                );

                return;
            }

            if (status === 409 && data.code === ERROR_CODE_DEPENDANT_RESOURCES_FOUND) {
                self.dependantResourcesData = {
                    dependantResourceBatches: data.dependantResourceBatches,
                    dependantResourcesCount: data.dependantResourcesCount,
                    detail: data.detail,
                    title: data.title,
                };

                const promise: Promise<ResolveDeleteArgument> = new Promise(
                    (resolve) => self.resolveDelete = resolve
                );

                promise.then(action((response) => {
                    if (!response.deleted) {
                        self.closeAllDialogs();

                        return response;
                    }

                    self.props.store.delete(data.resource.id)
                        .then(self.closeAllDialogs)
                        .catch(self.handleDeleteResponseError);
                }));

                return;
            }

            if (onDeleteError) {
                onDeleteError(data);
            }
        });

        self.handleDeleteDialogConfirmClick = action(() => {
            if (!self.resolveDelete) {
                throw new Error('The resolveDelete function is not set. This should not happen, and is likely a bug.');
            }

            self.resolveDelete({deleted: true});
        });

        self.handleDeleteDialogCancelClick = action(() => {
            if (!self.resolveDelete) {
                throw new Error('The resolveDelete function is not set. This should not happen, and is likely a bug.');
            }

            self.resolveDelete({deleted: false});
        });

        self.handleRequestItemMove = action((id: string | number) => {
            self.moveId = id;
            self.showMoveOverlay = true;

            const movePromise: Promise<ResolveMoveArgument> = new Promise((resolve) => self.resolveMove = resolve);
            movePromise.then(action((response) => {
                if (!response.moved || !response.parent) {
                    self.showMoveOverlay = false;
                    self.moveId = undefined;
                    return response;
                }

                if (!self.moveId) {
                    throw new Error('The moveId is not set. This should not happen and is likely a bug.');
                }

                // TODO do not hardcode "id", but use some kind of metadata instead
                self.props.store.move(self.moveId, response.parent.id).then(action(() => {
                    self.moveId = undefined;
                    self.showMoveOverlay = false;
                }));

                return response;
            }));

            return movePromise;
        });

        self.handleMoveOverlayConfirmClick = action((parent: Record<string, any>) => {
            if (!self.moveId) {
                throw new Error('The moveId is not set. This should not happen and is likely a bug.');
            }

            const element = self.props.store.findById(self.moveId);

            if (!element) {
                throw new Error('The moveId does not refer to an element. This should not happen and is likely a bug.');
            }

            if (!element._hasPermissions && !parent._hasPermissions) {
                if (!self.resolveMove) {
                    throw new Error(
                        'The resolveMove function is not set. This should not happen, and is likely a bug.'
                    );
                }

                self.resolveMove({moved: true, parent});
            } else {
                self.movingRestrictedTarget = parent;
            }
        });

        self.handleMoveOverlayClose = action(() => {
            if (!self.resolveMove) {
                throw new Error('The resolveMove function is not set. This should not happen, and is likely a bug.');
            }

            self.resolveMove({moved: false});
        });

        self.handleMovePermissionWarningConfirm = action(() => {
            if (!self.resolveMove) {
                throw new Error('The resolveMove function is not set. This should not happen, and is likely a bug.');
            }

            self.resolveMove({moved: true, parent: self.movingRestrictedTarget});
            self.movingRestrictedTarget = undefined;
        });

        self.handleMovePermissionWarningCancel = action(() => {
            self.movingRestrictedTarget = undefined;
        });

        self.handleRequestItemCopy = action((id: string | number) => {
            self.showCopyOverlay = true;

            const copyPromise: Promise<ResolveCopyArgument> = new Promise((resolve) => self.resolveCopy = resolve);
            copyPromise.then(action((response) => {
                if (!response.copied) {
                    self.showCopyOverlay = false;
                    return response;
                }

                // TODO do not hardcode "id", but use some kind of metadata instead
                self.props.store.copy(id, response.parent!.id, self.props?.onCopyFinished)
                    .then(action(() => {
                        self.showCopyOverlay = false;
                    }))
                    .catch(self.handleCopyResponseError);

                return response;
            }));

            return copyPromise;
        });

        self.handleCopyResponseError = action((response: Record<string, any>) => {
            const {onCopyError} = self.props;

            self.showCopyOverlay = false;

            response.json().then((data) => {
                if (onCopyError) {
                    onCopyError(data);
                }
            });
        });

        self.handleCopyOverlayConfirmClick = action((parent: Record<string, any>) => {
            if (!self.resolveCopy) {
                throw new Error('The resolveCopy function is not set. This should not happen, and is likely a bug.');
            }

            self.resolveCopy({copied: true, parent});
        });

        self.handleCopyOverlayClose = action(() => {
            if (!self.resolveCopy) {
                throw new Error('The resolveCopy function is not set. This should not happen, and is likely a bug.');
            }

            self.resolveCopy({copied: false});
        });

        self.handleRequestItemOrder = action((id: string | number, position: number) => {
            self.showOrderDialog = true;

            const orderPromise: Promise<ResolveOrderArgument> = new Promise((resolve) => self.resolveOrder = resolve);
            orderPromise.then(action((response) => {
                if (!response.ordered) {
                    self.showOrderDialog = false;
                    return response;
                }

                self.props.store.order(id, position).then(action(() => {
                    self.showOrderDialog = false;
                }));

                return response;
            }));

            return orderPromise;
        });

        self.handleOrderDialogConfirmClick = action(() => {
            if (!self.resolveOrder) {
                throw new Error('The resolveOrder function is not set. This should not happen, and is likely a bug.');
            }

            self.resolveOrder({ordered: true});
        });

        self.handleOrderDialogCancelClick = action(() => {
            if (!self.resolveOrder) {
                throw new Error('The resolveOrder function is not set. This should not happen, and is likely a bug.');
            }

            self.resolveOrder({ordered: false});
        });

        self.handlePageChange = (page: number) => {
            self.props.store.setPage(page);
        };

        self.handleLimitChange = (limit: number) => {
            self.props.store.setLimit(limit);
        };

        self.handleSort = (column: string, order: SortOrder) => {
            self.props.store.sort(column, order);
        };

        self.handleSearch = (search?: string | null | undefined) => {
            self.props.store.search(search);
        };

        self.handleFilterChange = (filter: {[key: string]: unknown}) => {
            self.props.store.filter(filter);
        };

        self.handleItemSelectionChange = (id: string | number, selected?: boolean) => {
            const {store} = self.props;
            const row = store.findById(id);

            if (!row) {
                return;
            }

            selected ? store.select(row) : store.deselect(row);
        };

        self.handleAllSelectionChange = (selected?: boolean) => {
            const {store} = self.props;

            store.visibleItems.forEach((item) => {
                // TODO do not hardcode "id", but use some kind of metadata instead
                if (!self.disabledIds.includes(item.id)) {
                    selected ? store.select(item) : store.deselect(item);
                }
            });
        };

        self.handleAdapterChange = (adapter: string) => {
            self.setCurrentAdapterKey(adapter);
        };

        self.handleItemActivate = (id?: string | null | undefined | number) => {
            const {allowActivateForDisabledItems, store} = self.props;

            if (!allowActivateForDisabledItems && self.disabledIds.includes(id as string | number)) {
                return;
            }

            store.activate(id);
        };

        self.handleItemDeactivate = (id: string | number) => {
            self.props.store.deactivate(id);
        };

        self.handleAdapterOptionsButtonClick = action(() => {
            self.adapterOptionsOpen = !self.adapterOptionsOpen;
        });

        self.handleAdapterOptionsClose = action(() => {
            self.adapterOptionsOpen = false;
        });

        self.handleColumnOptionsOpen = action(() => {
            self.columnOptionsOpen = true;
        });

        self.handleColumnOptionsClose = action(() => {
            self.columnOptionsOpen = false;
        });

        self.handleColumnOptionsChange = action((schema: Schema) => {
            self.columnOptionsOpen = false;
            self.props.store.changeUserSchema(schema);
        });

        self.validateAdapters();

        const {store} = self.props;

        self.adapterDisposer = intercept(self, 'currentAdapterKey', (change: IValueWillChange<any>) => {
            List.setAdapterSetting(store.listKey, store.userSettingsKey, change.newValue);
            return change;
        });
    },
    methods: {
        currentAdapterKey: undefined,
        showCopyOverlay: false,
        showDeleteDialog: false,
        showMoveOverlay: false,
        showDeleteSelectionDialog: false,
        allowConflictDeletion: true,
        showOrderDialog: false,
        adapterOptionsOpen: false,
        columnOptionsOpen: false,
        // a ref, because the dialog distinguishes a single resource from a list of them and mobx 4 arrays are no arrays
        referencingResourcesData: undefined,
        dependantResourcesData: undefined,
        movingRestrictedTarget: undefined,

        componentDidUpdate(prevProps: Props) {
            const {adapters, store, paginated} = this.props;
            if (!equal(adapters, prevProps.adapters)) {
                this.validateAdapters();
            }

            if (store !== prevProps.store) {
                store.updateLoadingStrategy(new this.currentAdapter.LoadingStrategy({
                    paginated: this.currentAdapter.paginatable && paginated,
                }));
                store.updateStructureStrategy(new this.currentAdapter.StructureStrategy());
            }
        },

        get currentAdapter(): ListAdapter {
            return listAdapterRegistry.get(this.currentAdapterKey);
        },

        get currentAdapterOptions(): Record<string, any> {
            return listAdapterRegistry.getOptions(this.currentAdapterKey);
        },

        get disabledIds(): Array<string | number> {
            const {
                disabledIds,
                itemDisabledCondition,
                store,
            } = this.props;

            const disabledItems = itemDisabledCondition
                ? store.visibleItems.filter((item) => jexl.evalSync(itemDisabledCondition, item))
                : [];

            // TODO do not hardcode "id", but use some kind of metadata instead
            return [...disabledIds, ...disabledItems.map((item) => item.id)];
        },

        get showColumnOptions(): boolean {
            return this.currentAdapter.hasColumnOptions && this.props.showColumnOptions;
        },

        validateAdapters() {
            const {adapters, store} = this.props;

            adapters.forEach((adapterName) => {
                if (!listAdapterRegistry.has(adapterName)) {
                    throw new Error(
                        'ListAdapter with the name "' + adapterName + '" does not exist.' +
                        'Did you forget to add it to the "listAdapterRegistry"?'
                    );
                }
            });

            if (!this.currentAdapterKey) {
                const adapterKey = List.getAdapterSetting(store.listKey, store.userSettingsKey);
                this.setCurrentAdapterKey(adapterKey || this.props.adapters[0]);
            }
        },

        renderDeleteReferencedResourceDialog() {
            if (!this.referencingResourcesData) {
                return null;
            }

            const {store} = this.props;

            return (
                <DeleteReferencedResourceDialog
                    allowDeletion={this.allowConflictDeletion}
                    confirmLoading={store.deleting || store.deletingSelection}
                    onCancel={this.handleDeleteDialogCancelClick}
                    onConfirm={this.handleDeleteDialogConfirmClick}
                    referencingResourcesData={this.referencingResourcesData}
                />
            );
        },

        get deleteDependantResourcesDialogRequestOptions(): Record<string, any> {
            const {store} = this.props;

            return store.queryOptions;
        },

        renderDeleteDependantResourcesDialog() {
            if (!this.dependantResourcesData) {
                return null;
            }

            return (
                <DeleteDependantResourcesDialog
                    dependantResourcesData={this.dependantResourcesData}
                    onCancel={this.handleDeleteDialogCancelClick}
                    onFinish={this.handleDeleteDialogConfirmClick}
                    requestOptions={this.deleteDependantResourcesDialogRequestOptions}
                />
            );
        },
    },
    statics: {
        getAdapterSetting(listKey: string, userSettingsKey: string): string {
            const key = [USER_SETTING_PREFIX, listKey, userSettingsKey, USER_SETTING_ADAPTER].join('.');

            return userStore.getPersistentSetting(key);
        },
        setAdapterSetting(listKey: string, userSettingsKey: string, value?: any) {
            const key = [USER_SETTING_PREFIX, listKey, userSettingsKey, USER_SETTING_ADAPTER].join('.');

            userStore.setPersistentSetting(key, value);
        },
    },
});

decorate(List, {
    currentAdapterKey: observable,
    showCopyOverlay: observable,
    showDeleteDialog: observable,
    showMoveOverlay: observable,
    showDeleteSelectionDialog: observable,
    allowConflictDeletion: observable,
    showOrderDialog: observable,
    adapterOptionsOpen: observable,
    columnOptionsOpen: observable,
    referencingResourcesData: observable.ref,
    dependantResourcesData: observable,
    movingRestrictedTarget: observable,
    currentAdapter: computed,
    currentAdapterOptions: computed,
    disabledIds: computed,
    showColumnOptions: computed,
    deleteDependantResourcesDialogRequestOptions: computed,
});

export default List;
