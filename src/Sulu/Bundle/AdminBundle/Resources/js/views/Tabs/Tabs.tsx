import React, {Fragment} from 'react';
import {autorun, computed, decorate} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import TabsComponent from '../../components/Tabs';
import {translate} from '../../utils/Translator';
import {Route} from '../../services/Router';
import Badge, {type BadgeOptions} from '../../containers/Badge';
import View from '../../components/View';
import tabsStyles from './tabs.scss';
import type {ViewProps} from '../../containers/ViewRenderer';
import type {ReactElement, ReactNode} from 'react';

type OptionalProps = 'children' | 'childrenProps' | 'header' | 'routeChildren' | 'selectedIndex' | 'title';
type Props<T> = Omit<ViewProps, OptionalProps> & {
    children?: (arg0: T) => ReactElement<any> | null,
    childrenProps: T,
    header?: ReactNode,
    routeChildren?: Array<Route>,
    selectedIndex?: number,
    title?: string,
};

interface TabsSelf {
    redirectToRouteWithHighestPriorityDisposer: () => void,
    readonly tabRouteWithHighestPriority: Route | undefined,
    readonly routeChildren: Array<Route>,
    readonly sortedTabRoutes: Array<Route>,
    redirectToRouteWithHighestPriority: () => void,
    handleSelect: (index: number) => void,
}

const Tabs = extendable(function Tabs(props: Props<any>, self: TabsSelf) {
    const {children, childrenProps, header, router, route, selectedIndex, title, isRootView} = props;

    const childComponent = children ? children(childrenProps) : null;

    const selectedTabIndex = selectedIndex !== undefined
        ? selectedIndex
        : childComponent
            ? self.sortedTabRoutes.findIndex((childRoute) => childRoute === childComponent.props.route)
            : undefined;

    const disableGap = selectedTabIndex !== undefined
        ? self.sortedTabRoutes[selectedTabIndex]?.options?.disableTabGap
        : false;

    const showTabs = isRootView || self.sortedTabRoutes.length > 1;
    const type = isRootView ? 'root' : 'nested';

    const className = classNames(
        tabsStyles.tabsContainer,
        tabsStyles[type],
        {
            [tabsStyles.disableGap]: disableGap && !isRootView,
        }
    );

    return (
        <Fragment>
            {title && <h1>{title}</h1>}
            <div className={className}>
                {showTabs &&
                    <TabsComponent
                        onSelect={self.handleSelect}
                        selectedIndex={selectedTabIndex}
                        type={type}
                    >
                        {self.sortedTabRoutes.map((tabRoute) => {
                            const tabTitle = tabRoute.options.tabTitle;
                            const tabBadges = tabRoute.options.tabBadges || [];

                            const badges = (Object.values(tabBadges) as any).map(
                                (badge: BadgeOptions, index: number) => {
                                    if (typeof badge !== 'object') {
                                        throw new Error(
                                            `The value of a badge entry must be an object,
                                        but ${typeof badge} was given!`
                                        );
                                    }

                                    return (
                                        <Badge
                                            dataPath={badge.dataPath}
                                            key={index}
                                            requestParameters={badge.requestParameters}
                                            routeName={badge.routeName}
                                            router={router}
                                            routerAttributesToRequest={badge.routerAttributesToRequest}
                                            tabViewRoute={route}
                                            visibleCondition={badge.visibleCondition}
                                        />
                                    );
                                });

                            return (
                                <TabsComponent.Tab badges={badges} key={tabRoute.name} type={type}>
                                    {tabTitle ? translate(tabTitle) : tabRoute.name}
                                </TabsComponent.Tab>
                            );
                        })}
                    </TabsComponent>
                }
            </div>

            {
                isRootView
                    ? <View>
                        {header}
                        {childComponent}
                    </View>
                    : <>
                        {header}
                        {childComponent}
                    </>
            }

        </Fragment>
    );
}, {
    defaultProps: {
        childrenProps: {},
    },
    setup(self) {
        self.redirectToRouteWithHighestPriority = (): void => {
            const {route, router} = self.props;

            if (!route.children.includes(router.route) && router.route !== route) {
                return;
            }

            if (self.sortedTabRoutes.includes(router.route)) {
                return;
            }

            if (!self.tabRouteWithHighestPriority) {
                return;
            }

            router.redirect(self.tabRouteWithHighestPriority.name, router.attributes);
        };

        self.handleSelect = (index: number) => {
            const {route, router} = self.props;

            const {
                options: {
                    routerAttributesToBlacklist,
                },
            } = route;

            const filteredAttributes = routerAttributesToBlacklist
                ? Object.keys(router.attributes)
                    .filter((key) => !routerAttributesToBlacklist.includes(key))
                    .reduce((attributes, key) => {
                        attributes[key] = router.attributes[key];
                        return attributes;
                    }, {})
                : router.attributes;

            router.navigate(self.sortedTabRoutes[index].name, filteredAttributes);
        };

        self.redirectToRouteWithHighestPriorityDisposer = autorun(self.redirectToRouteWithHighestPriority);
    },
    methods: {
        componentWillUnmount() {
            this.redirectToRouteWithHighestPriorityDisposer();
        },

        get tabRouteWithHighestPriority(): Route | undefined {
            return this.routeChildren.reduce<Route | undefined>((prioritizedRoute, route) => {
                if (!prioritizedRoute) {
                    return route;
                }

                const {
                    options: {
                        tabPriority: highestTabPriority = 0,
                    },
                } = prioritizedRoute;

                const {
                    options: {
                        tabPriority = 0,
                    },
                } = route;

                if (highestTabPriority >= tabPriority) {
                    return prioritizedRoute;
                }

                return route;
            }, undefined);
        },

        get routeChildren(): Array<Route> {
            const {route, routeChildren} = this.props;

            return routeChildren || route.children;
        },

        get sortedTabRoutes(): Array<Route> {
            return this.routeChildren.concat()
                .sort((childRoute1, childRoute2) => {
                    const {tabOrder: tabOrder1 = 0} = childRoute1.options;
                    const {tabOrder: tabOrder2 = 0} = childRoute2.options;

                    return tabOrder1 - tabOrder2;
                });
        },
    },
});

decorate(Tabs, {
    tabRouteWithHighestPriority: computed,
    routeChildren: computed,
    sortedTabRoutes: computed,
});

export default Tabs;
