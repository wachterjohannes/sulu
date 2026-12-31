import {action, computed, decorate, observable, toJS} from 'mobx';
import React, {Fragment} from 'react';
import equals from 'fast-deep-equal';
import {extendable} from '../../compat/extendable';
import {default as ListContainer, ListStore} from '../../containers/List';
import {withToolbar} from '../../containers/Toolbar';
import {translate} from '../../utils/Translator';
import ResourceStore from '../../stores/ResourceStore';
import {Route} from '../../services/Router';
import listToolbarActionRegistry from './registries/listToolbarActionRegistry';
import listItemActionRegistry from './registries/listItemActionRegistry';
import AbstractListToolbarAction from './toolbarActions/AbstractListToolbarAction';
import AbstractListItemAction from './itemActions/AbstractListItemAction';
import listStyles from './list.scss';
import type {ItemActionConfig, ObservableOptions} from '../../containers/List/types';
import type {ViewProps} from '../../containers/ViewRenderer';
import type {ComponentRef} from 'react';
import type {IObservableValue} from 'mobx';

const DEFAULT_USER_SETTINGS_KEY = 'list';
const DEFAULT_LIMIT = 10;

type Props = ViewProps & {
    locale?: IObservableValue<string>,
    locales?: Array<string>,
    onItemAdd?: (parentId?: string | null | undefined | number) => void,
    onItemClick?: (itemId: string | number) => void,
    resourceStore?: ResourceStore,
    title?: string,
};

interface ListSelf {
    page: IObservableValue<number>,
    locale: IObservableValue<string>,
    listStore: ListStore,
    list: ComponentRef<typeof ListContainer> | null | undefined,
    toolbarActions: Array<AbstractListToolbarAction>,
    itemActions: Array<AbstractListItemAction>,
    errors: Array<string>,
    showSuccess: IObservableValue<boolean>,
    readonly locales: Array<string> | undefined,
    buildMetadataOptions(
        attributes: Record<string, any>,
        routerAttributesToListMetadata: {[key: string | number]: string},
        resourceStorePropertiesToListMetadata: {[key: string | number]: string},
        resourceStore: ResourceStore | null | undefined,
        metadataRequestParameters: {[key: string | number]: string}
    ): Record<string, any>,
    buildListStoreOptions(
        requestParameters: Record<string, any>,
        attributes: Record<string, any>,
        routerAttributesToListRequest: {[key: string | number]: string},
        resourceStorePropertiesToListRequest: {[key: string | number]: string},
        resourceStore?: ResourceStore | null | undefined
    ): Record<string, any>,
    addItem: (parentId?: string | null | undefined | number) => void,
    handleItemClick: (itemId: string | number) => void,
    getItemActionConfigs: (item?: Record<string, any> | null | undefined) => Array<ItemActionConfig>,
    requestSelectionDelete: (allowConflictDelete?: boolean) => void,
    reload: () => void,
    showSuccessSnackbar: () => void,
    setListRef: (list?: ComponentRef<typeof ListContainer> | null | undefined) => void,
    handleCopyError: (error?: Record<string, any>) => void,
    handleDeleteError: (error?: Record<string, any>) => void,
}

/** The instance which toolbar actions and item actions get. */
export type ListView = ListSelf & {props: Props};

const List = extendable(function List(props: Props, self: ListSelf) {
    const {
        onItemAdd,
        onItemClick,
        router: {
            route: {
                options: {
                    adapters,
                    addView,
                    editView,
                    filterable,
                    itemDisabledCondition,
                    searchable,
                    selectable,
                    paginated,
                    adapterOptions,
                    hideColumnOptions,
                    title: routeTitle,
                },
            },
        },
        title: propTitle,
    } = props;

    const title = routeTitle ? translate(routeTitle) : propTitle;

    return (
        <Fragment>
            <div className={listStyles.listContainer}>
                <ListContainer
                    adapterOptions={adapterOptions}
                    adapters={adapters}
                    filterable={filterable}
                    header={title && <h1>{title}</h1>}
                    itemActionsProvider={self.getItemActionConfigs}
                    itemDisabledCondition={itemDisabledCondition}
                    onCopyError={self.handleCopyError}
                    onDeleteError={self.handleDeleteError}
                    onItemAdd={onItemAdd || addView ? self.addItem : undefined}
                    onItemClick={onItemClick || editView ? self.handleItemClick : undefined}
                    paginated={paginated}
                    ref={self.setListRef}
                    searchable={searchable}
                    selectable={selectable}
                    showColumnOptions={!hideColumnOptions}
                    store={self.listStore}
                />
                {self.toolbarActions.map((toolbarAction) => toolbarAction.getNode())}
                {self.itemActions.map((itemAction) => itemAction.getNode())}
            </div>
        </Fragment>
    );
}, {
    setup(self) {
        self.page = observable.box() as IObservableValue<number>;
        self.showSuccess = observable.box(false);

        self.addItem = (parentId?: string | null | undefined | number) => {
            const {onItemAdd, router} = self.props;
            const {
                route: {
                    options: {
                        addView,
                    },
                },
            } = router;

            if (onItemAdd) {
                onItemAdd(parentId);
                return;
            }

            router.navigate(addView, {locale: self.locale.get(), parentId});
        };

        self.handleItemClick = (itemId: string | number) => {
            const {onItemClick, router} = self.props;
            const {
                route: {
                    options: {
                        editView,
                    },
                },
            } = router;

            if (onItemClick) {
                onItemClick(itemId);
                return;
            }

            router.navigate(editView, {id: itemId, locale: self.locale.get()});
        };

        self.getItemActionConfigs = (item?: Record<string, any> | null | undefined): Array<ItemActionConfig> => {
            return self.itemActions.map((itemAction) => itemAction.getItemActionConfig(item));
        };

        self.requestSelectionDelete = (allowConflictDelete: boolean = true) => {
            if (!self.list) {
                throw new Error('List not created yet.');
            }

            self.list.requestSelectionDelete(allowConflictDelete);
        };

        self.reload = () => {
            self.listStore.reload();
        };

        self.showSuccessSnackbar = action(() => {
            self.showSuccess.set(true);
        });

        self.setListRef = (list?: ComponentRef<typeof ListContainer> | null | undefined) => {
            self.list = list;
        };

        self.handleCopyError = action((error?: Record<string, any>): void => {
            const message = error?.detail || error?.title || translate('sulu_admin.unexpected_copy_server_error');

            self.errors.push(message);
        });

        self.handleDeleteError = action((error?: Record<string, any>): void => {
            const message = error?.detail || error?.title || translate('sulu_admin.unexpected_delete_server_error');

            self.errors.push(message);
        });

        const {locale, resourceStore, router} = self.props;
        const {
            attributes,
            route: {
                options: {
                    adapters,
                    requestParameters = {},
                    listKey,
                    resourceKey,
                    routerAttributesToListRequest = {},
                    resourceStorePropertiesToListRequest = {},
                    userSettingsKey = DEFAULT_USER_SETTINGS_KEY,
                    routerAttributesToListMetadata = {},
                    resourceStorePropertiesToListMetadata = {},
                    metadataRequestParameters = {},
                },
            },
        } = router;

        if (!resourceKey) {
            throw new Error('The route does not define the mandatory "resourceKey" option');
        }

        if (!listKey) {
            throw new Error('The route does not define the mandatory "listKey" option');
        }

        if (!adapters) {
            throw new Error('The route does not define the mandatory "adapters" option');
        }

        // A list inside resource tabs shares the locale of their resource, so switching it updates the tabs as well.
        self.locale = locale || resourceStore?.locale || observable.box() as IObservableValue<string>;

        const observableOptions: ObservableOptions = {page: self.page};

        router.bind('page', self.page, 1);

        if (self.locales) {
            router.bind('locale', self.locale);
            observableOptions.locale = self.locale;
        }

        const listStoreOptions = self.buildListStoreOptions(
            requestParameters,
            attributes,
            routerAttributesToListRequest,
            resourceStorePropertiesToListRequest,
            resourceStore
        );

        const metadataOptions = self.buildMetadataOptions(
            attributes,
            routerAttributesToListMetadata,
            resourceStorePropertiesToListMetadata,
            resourceStore,
            metadataRequestParameters
        );

        self.listStore = new ListStore(
            resourceKey,
            listKey,
            userSettingsKey,
            observableOptions,
            listStoreOptions,
            metadataOptions
        );

        router.bind('active', self.listStore.active);
        router.bind('sortColumn', self.listStore.sortColumn);
        router.bind('sortOrder', self.listStore.sortOrder);
        router.bind('search', self.listStore.searchTerm);
        router.bind('limit', self.listStore.limit, DEFAULT_LIMIT);
        router.bind('filter', self.listStore.filterOptions, {});
    },
    methods: {
        toolbarActions: [],
        itemActions: [],
        errors: [],

        componentDidUpdate(prevProps: Props) {
            const {
                route: {
                    options: {
                        locales,
                    },
                },
            } = this.props.router;

            const {
                route: {
                    options: {
                        prevLocales,
                    },
                },
            } = prevProps.router;

            if (!equals(locales, prevLocales)) {
                this.toolbarActions.forEach((toolbarAction) => {
                    toolbarAction.setLocales(locales);
                });

                this.itemActions.forEach((itemAction) => {
                    itemAction.setLocales(locales);
                });
            }
        },

        get locales(): Array<string> | undefined {
            const {
                locales: propsLocales,
                router: {
                    route: {
                        options: {
                            locales: routeLocales,
                        },
                    },
                },
            } = this.props;

            return routeLocales ? routeLocales : propsLocales;
        },

        buildMetadataOptions(
            attributes: Record<string, any>,
            routerAttributesToListMetadata: {[key: string | number]: string},
            resourceStorePropertiesToListMetadata: {[key: string | number]: string},
            resourceStore: ResourceStore | null | undefined,
            metadataRequestParameters: {[key: string | number]: string}
        ) {
            const metadataOptions: Record<string, any> = {...metadataRequestParameters};
            routerAttributesToListMetadata = toJS(routerAttributesToListMetadata);

            Object.keys(routerAttributesToListMetadata).forEach((key) => {
                const listOptionKey = routerAttributesToListMetadata[key];
                const attributeName = isNaN(Number(key)) ? key : routerAttributesToListMetadata[key];

                metadataOptions[listOptionKey] = attributes[attributeName];
            });

            resourceStorePropertiesToListMetadata = toJS(resourceStorePropertiesToListMetadata);
            Object.keys(resourceStorePropertiesToListMetadata).forEach((key) => {
                const listMetadataKey = resourceStorePropertiesToListMetadata[key];
                const attributeName = isNaN(Number(key)) ? key : resourceStorePropertiesToListMetadata[key];

                if (!resourceStore || !resourceStore.data) {
                    return;
                }

                metadataOptions[listMetadataKey] = resourceStore.data[attributeName];
            });

            return metadataOptions;
        },

        buildListStoreOptions(
            requestParameters: Record<string, any>,
            attributes: Record<string, any>,
            routerAttributesToListRequest: {[key: string | number]: string},
            resourceStorePropertiesToListRequest: {[key: string | number]: string},
            resourceStore?: ResourceStore | null | undefined
        ) {
            const listStoreOptions = requestParameters ? requestParameters : {};
            routerAttributesToListRequest = toJS(routerAttributesToListRequest);
            Object.keys(routerAttributesToListRequest).forEach((key) => {
                const listOptionKey = routerAttributesToListRequest[key];
                const attributeName = isNaN(Number(key)) ? key : routerAttributesToListRequest[key];

                listStoreOptions[listOptionKey] = attributes[attributeName];
            });

            resourceStorePropertiesToListRequest = toJS(resourceStorePropertiesToListRequest);
            Object.keys(resourceStorePropertiesToListRequest).forEach((key) => {
                const listOptionKey = resourceStorePropertiesToListRequest[key];
                const attributeName = isNaN(Number(key)) ? key : resourceStorePropertiesToListRequest[key];

                if (!resourceStore || !resourceStore.data) {
                    return;
                }

                listStoreOptions[listOptionKey] = resourceStore.data[attributeName];
            });

            return listStoreOptions;
        },

        componentDidMount() {
            const {resourceStore, router} = this.props;
            const {
                route: {
                    options: {
                        locales,
                        toolbarActions = [],
                        itemActions = [],
                    },
                },
            } = router;

            toolbarActions.forEach((toolbarAction) => {
                if (typeof toolbarAction !== 'object') {
                    throw new Error(
                        'The value of a toolbarAction entry must be an object, but '
                            + typeof toolbarAction + ' was given!'
                    );
                }

                this.toolbarActions.push(new (listToolbarActionRegistry.get(toolbarAction.type))(
                    this.listStore,
                    this,
                    router,
                    locales,
                    resourceStore,
                    toolbarAction.options
                ));
            });

            itemActions.forEach((itemAction) => {
                if (typeof itemAction !== 'object') {
                    throw new Error(
                        'The value of a itemAction entry must be an object, but ' + typeof itemAction + ' was given!'
                    );
                }

                this.itemActions.push(new (listItemActionRegistry.get(itemAction.type))(
                    this.listStore,
                    this,
                    router,
                    locales,
                    resourceStore,
                    itemAction.options
                ));
            });
        },

        componentWillUnmount() {
            this.listStore.destroy();

            this.toolbarActions.forEach((toolbarAction) => toolbarAction.destroy());
        },
    },
    statics: {
        remountViewOnLogin: true,
        getDerivedRouteAttributes(route: Route) {
            const {
                options: {
                    listKey,
                    userSettingsKey = DEFAULT_USER_SETTINGS_KEY,
                },
            } = route;

            const limit = ListStore.getLimitSetting(listKey, userSettingsKey);

            return {
                active: ListStore.getActiveSetting(listKey, userSettingsKey),
                filter: ListStore.getFilterSetting(listKey, userSettingsKey),
                sortColumn: ListStore.getSortColumnSetting(listKey, userSettingsKey),
                sortOrder: ListStore.getSortOrderSetting(listKey, userSettingsKey),
                limit: limit === DEFAULT_LIMIT ? undefined : limit,
            };
        },
    },
});

decorate(List, {
    toolbarActions: observable,
    itemActions: observable,
    errors: observable,
    locales: computed,
    componentDidMount: action,
});

export default withToolbar(List, function(this: ListView) {
    const {errors, showSuccess} = this;
    const {router} = this.props;

    const {
        attributes,
        route: {
            options: {
                backView,
                routerAttributesToBackView,
            },
        },
    } = router;

    const backButton = backView
        ? {
            onClick: () => {
                const options: Record<string, any> = {};

                if (routerAttributesToBackView) {
                    Object.keys(toJS(routerAttributesToBackView)).forEach((key) => {
                        const formOptionKey = routerAttributesToBackView[key];
                        const attributeName = isNaN(Number(key)) ? key : routerAttributesToBackView[key];

                        options[formOptionKey] = attributes[attributeName];
                    });
                }

                if (this.locale) {
                    options.locale = this.locale.get();
                }
                router.restore(backView, options);
            },
        }
        : undefined;
    const locale = this.locales
        ? {
            value: this.locale.get(),
            onChange: action((locale) => {
                this.locale.set(locale);
            }),
            options: this.locales.map((locale) => ({
                value: locale,
                label: locale,
            })),
        }
        : undefined;

    const items = this.toolbarActions
        .map((toolbarAction) => toolbarAction.getToolbarItemConfig())
        .filter((item) => item != null);

    return {
        backButton,
        errors,
        locale,
        items,
        showSuccess,
    };
});
