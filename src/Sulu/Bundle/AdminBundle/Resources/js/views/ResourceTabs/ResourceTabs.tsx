import React from 'react';
import {autorun, computed, decorate, observable, toJS, untracked} from 'mobx';
import jexl from 'jexl';
import {extendable} from '../../compat/extendable';
import Loader from '../../components/Loader';
import Tabs from '../../views/Tabs';
import ResourceStore from '../../stores/ResourceStore';
import Router, {Route} from '../../services/Router';
import resourceTabsStyles from './resourceTabs.scss';
import type {IObservableValue} from 'mobx';
import type {AttributeMap} from '../../services/Router';
import type {ViewProps} from '../../containers/ViewRenderer';

type Props = Omit<ViewProps, 'locales' | 'titleProperty'> & {
    locales?: Array<string>,
    titleProperty?: string,
};

interface ResourceTabsSelf {
    resourceStore: ResourceStore,
    reloadResourceStoreOnRouteChangeDisposer: () => void,
    disposeCreateResourceStoreOnRouteChangeDisposer: () => void,
    createResourceStoreDisposer: () => void,
    readonly router: Router,
    readonly route: Route,
    readonly idRouterAttribute: string,
    readonly id: string | number | undefined,
    readonly resourceKey: string,
    getTabRoute: (route?: Route | null | undefined) => Route | null | undefined,
    getResourceRequestOptions: (
        route: Route | null | undefined,
        attributes: AttributeMap
    ) => Record<string, unknown>,
    createResourceStore: () => void,
    disposeCreateResourceStoreOnRouteChange: (route?: Route | null | undefined) => boolean,
    reloadResourceStoreOnRouteChange: (
        route?: Route | null | undefined,
        attributes?: AttributeMap | null | undefined
    ) => boolean,
    updateLoadOptions: (route?: Route | null | undefined, attributes?: AttributeMap | null | undefined) => void,
    readonly locales: Array<string> | undefined,
    readonly title: string | undefined,
    readonly sortedTabRoutes: Array<Route>,
    readonly tabRouteWithHighestPriority: Route | undefined,
    readonly visibleTabRoutes: Array<Route>,
}

const ResourceTabs = extendable(function ResourceTabs(props: Props, self: ResourceTabsSelf) {
    const {children} = props;

    const childComponent = children
        ? children({locales: self.locales, resourceStore: self.resourceStore, title: self.title})
        : null;

    const selectedRouteIndex = childComponent
        ? self.visibleTabRoutes.findIndex((childRoute) => childRoute === childComponent.props.route)
        : undefined;

    return self.resourceStore.initialized
        ? (
            <Tabs {...props} routeChildren={self.visibleTabRoutes} selectedIndex={selectedRouteIndex}>
                {() => childComponent}
            </Tabs>
        )
        : (
            <div className={resourceTabsStyles.loader}>
                <Loader />
            </div>
        );
}, {
    setup(self) {
        self.createResourceStore = () => {
            const options: {locale?: IObservableValue<string>} = {};
            if (self.locales) {
                options.locale = observable.box() as IObservableValue<string>;
                self.router.bind('locale', options.locale);
            }

            if (self.resourceStore) {
                self.resourceStore.destroy();
            }

            self.resourceStore = new ResourceStore(
                self.resourceKey,
                self.id,
                options,
                untracked(() => self.getResourceRequestOptions(self.router.route, self.router.attributes))
            );
        };

        self.disposeCreateResourceStoreOnRouteChange = (route?: Route | null | undefined) => {
            // This only works for the first level of childs
            if (!(route && self.route.children.includes(route)) && self.route !== route) {
                // Avoid loading data for the old resourceKey with the new ID when switching to a different form
                self.createResourceStoreDisposer();
            }

            return true;
        };

        self.reloadResourceStoreOnRouteChange = (
            route?: Route | null | undefined,
            attributes?: AttributeMap | null | undefined
        ) => {
            if (attributes && self.id !== attributes[self.idRouterAttribute]) {
                // No reload necessary, because if the ID changes the resourceStore itself will reload
                return true;
            }

            if (self.router.route === self.route || self.router.route === route) {
                // The tab the tabs redirect to might be another one than the resource was loaded for
                self.updateLoadOptions(route, attributes);

                return true;
            }

            // This only works for the first level of childs
            if ((route && self.route.children.includes(route)) || self.route === route) {
                self.updateLoadOptions(route, attributes);
                self.resourceStore.reload();
            }

            return true;
        };

        self.createResourceStoreDisposer = autorun(self.createResourceStore);

        self.disposeCreateResourceStoreOnRouteChangeDisposer = self.router.addUpdateRouteHook(
            self.disposeCreateResourceStoreOnRouteChange
        );

        self.reloadResourceStoreOnRouteChangeDisposer = self.router.addUpdateRouteHook(
            self.reloadResourceStoreOnRouteChange
        );
    },
    methods: {
        get router(): Router {
            return this.props.router;
        },

        get route(): Route {
            return this.props.route;
        },

        get idRouterAttribute(): string {
            const {
                route: {
                    options: {
                        idRouterAttribute = 'id',
                    },
                },
            } = this.props;

            return idRouterAttribute;
        },

        get id(): string | number | undefined {
            const {
                router: {
                    attributes: {
                        [this.idRouterAttribute]: id,
                    },
                },
            } = this.props;

            if (id !== undefined && typeof id !== 'string' && typeof id !== 'number') {
                throw new Error(
                    'The "' + this.idRouterAttribute + '" router attribute must be a string or a number if given!'
                );
            }

            return id;
        },

        get resourceKey(): string {
            const {
                route: {
                    options: {
                        resourceKey,
                    },
                },
            } = this.props;

            if (!resourceKey) {
                throw new Error('The route does not define the mandatory "resourceKey" option');
            }

            return resourceKey;
        },

        getTabRoute(route?: Route | null | undefined): Route | null | undefined {
            let tabRoute = route;
            while (tabRoute && !this.route.children.includes(tabRoute)) {
                tabRoute = tabRoute.parent;
            }

            // Before the tabs redirect to a tab, the resource is loaded for the tab they will open
            return tabRoute || this.tabRouteWithHighestPriority;
        },

        getResourceRequestOptions(route: Route | null | undefined, attributes: AttributeMap): Record<string, unknown> {
            const tabRoute = this.getTabRoute(route);
            if (!tabRoute) {
                return {};
            }

            const {
                resourceKey,
                routerAttributesToFormRequest: tabRouterAttributesToFormRequest = {},
            } = tabRoute.options;

            // A tab with a resourceKey of its own loads its resource itself, so the attributes of that tab are not used
            const hasOwnResourceKey = resourceKey && resourceKey !== this.resourceKey;

            const resourceRequestOptions: Record<string, unknown> = {};
            [
                this.route.options.routerAttributesToFormRequest,
                hasOwnResourceKey ? undefined : tabRouterAttributesToFormRequest,
            ].forEach((routerAttributesToFormRequest = {}) => {
                Object.keys(toJS(routerAttributesToFormRequest)).forEach((key) => {
                    const formOptionKey = routerAttributesToFormRequest[key];
                    const attributeName = isNaN(Number(key)) ? key : formOptionKey;

                    resourceRequestOptions[formOptionKey] = attributes[attributeName];
                });
            });

            return resourceRequestOptions;
        },

        updateLoadOptions(route?: Route | null | undefined, attributes?: AttributeMap | null | undefined) {
            this.resourceStore.loadOptions = this.getResourceRequestOptions(
                route,
                attributes || this.router.attributes
            );
        },

        componentWillUnmount() {
            this.resourceStore.destroy();
            this.reloadResourceStoreOnRouteChangeDisposer();
            this.createResourceStoreDisposer();
            this.disposeCreateResourceStoreOnRouteChangeDisposer();
        },

        get locales(): Array<string> | undefined {
            const {
                locales: propsLocales,
                route: {
                    options: {
                        locales: routeLocales,
                    },
                },
            } = this.props;

            return routeLocales ? routeLocales : propsLocales;
        },

        get title(): string | undefined {
            const {
                route: {
                    options: {
                        titleProperty: routeTitleProperty,
                    },
                },
                titleProperty,
            } = this.props;

            if (!this.resourceStore.initialized && this.resourceStore.loading) {
                return undefined;
            }

            return this.resourceStore.data[titleProperty || routeTitleProperty];
        },

        get sortedTabRoutes(): Array<Route> {
            const {route} = this.props;

            return route.children.concat()
                .sort((childRoute1, childRoute2) => {
                    const {tabOrder: tabOrder1 = 0} = childRoute1.options;
                    const {tabOrder: tabOrder2 = 0} = childRoute2.options;

                    return tabOrder1 - tabOrder2;
                });
        },

        get tabRouteWithHighestPriority(): Route | undefined {
            return this.sortedTabRoutes.reduce<Route | undefined>((prioritizedRoute, route) => {
                const {tabPriority: highestTabPriority = 0} = prioritizedRoute ? prioritizedRoute.options : {};
                const {tabPriority = 0} = route.options;

                return prioritizedRoute && highestTabPriority >= tabPriority ? prioritizedRoute : route;
            }, undefined);
        },

        get visibleTabRoutes(): Array<Route> {
            const data = toJS(this.resourceStore.data);

            return this.sortedTabRoutes
                .filter((childRoute) => {
                    const {
                        options: {
                            tabCondition,
                        },
                    } = childRoute;

                    return !tabCondition || jexl.evalSync(tabCondition, data);
                });
        },
    },
});

decorate(ResourceTabs, {
    router: computed,
    route: computed,
    idRouterAttribute: computed,
    id: computed,
    resourceKey: computed,
    locales: computed.struct,
    title: computed,
    sortedTabRoutes: computed,
    tabRouteWithHighestPriority: computed,
    visibleTabRoutes: computed,
});

export default ResourceTabs;
