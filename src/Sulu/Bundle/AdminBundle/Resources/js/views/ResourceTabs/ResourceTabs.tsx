import React from 'react';
import {autorun, computed, decorate, observable, toJS} from 'mobx';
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
    readonly id: string | number | undefined,
    readonly resourceKey: string,
    createResourceStore: () => void,
    disposeCreateResourceStoreOnRouteChange: (route?: Route | null | undefined) => boolean,
    reloadResourceStoreOnRouteChange: (
        route?: Route | null | undefined,
        attributes?: AttributeMap | null | undefined
    ) => boolean,
    readonly locales: Array<string> | undefined,
    readonly title: string | undefined,
    readonly sortedTabRoutes: Array<Route>,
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

            self.resourceStore = new ResourceStore(self.resourceKey, self.id, options);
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
            if (attributes && self.id !== attributes.id) {
                // No reload necessary, because if the ID changes the resourceStore itself will reload
                return true;
            }

            if (self.router.route === self.route || self.router.route === route) {
                return true;
            }

            // This only works for the first level of childs
            if ((route && self.route.children.includes(route)) || self.route === route) {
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

        get id(): string | number | undefined {
            const {
                router: {
                    attributes: {
                        id,
                    },
                },
            } = this.props;

            if (id !== undefined && typeof id !== 'string' && typeof id !== 'number') {
                throw new Error('The "id" router attribute must be a string or a number if given!');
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
    id: computed,
    resourceKey: computed,
    locales: computed.struct,
    title: computed,
    sortedTabRoutes: computed,
    visibleTabRoutes: computed,
});

export default ResourceTabs;
