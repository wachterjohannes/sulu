import React from 'react';
import {extendObservable, reaction} from 'mobx';
import {extendable} from '../../compat/extendable';
import Router, {getViewKeyFromRoute, Route} from '../../services/Router';
import userStore from '../../stores/userStore';
import View from '../../components/View';
import viewRegistry from './registries/viewRegistry';
import viewRendererContext from './viewRendererContext';
import type {ReactElement} from 'react';

type Props = {
    router: Router,
    sidebarAvailable: boolean,
    toolbarStoreKey?: string,
};

const UPDATE_ROUTE_HOOK_PRIORITY = 1024;

type Self = {
    lastUserId: number | null | undefined,
    loginCount: number,
    props: Props,
    renderView: (route: Route, child?: ReactElement<any> | null) => ReactElement<any>,
    updateLoginCountDisposer: (() => any) | null | undefined,
    updateUserChangeCountDisposer: (() => any) | null | undefined,
    userChangeCount: number,
};

export default extendable(function ViewRenderer(props: Props, self: Self) {
    const {router, sidebarAvailable, toolbarStoreKey} = props;

    return (
        <viewRendererContext.Provider value={{sidebarAvailable, toolbarStoreKey}}>
            {self.renderView(router.route)}
        </viewRendererContext.Provider>
    );
}, {
    defaultProps: {
        sidebarAvailable: true,
    },
    methods: {
        componentDidMount() {
            const {router} = this.props;

            router.addUpdateRouteHook((newRoute, newAttributes) => {
                const {attributes: oldAttributes, route: oldRoute} = router;
                if (getViewKeyFromRoute(newRoute, newAttributes) !== getViewKeyFromRoute(oldRoute, oldAttributes)) {
                    router.clearBindings();
                }

                return true;
            }, UPDATE_ROUTE_HOOK_PRIORITY);

            this.updateLoginCountDisposer = reaction(
                () => (userStore.loggedIn),
                (newIsLoggedIn) => {
                    if (newIsLoggedIn) {
                        this.loginCount = this.loginCount + 1;
                    }
                }
            );

            this.lastUserId = userStore.user ? userStore.user.id : undefined;
            this.updateUserChangeCountDisposer = reaction(
                () => (userStore.user ? userStore.user.id : undefined),
                (newUserId) => {
                    if (newUserId === undefined) {
                        return;
                    }

                    if (this.lastUserId !== undefined && this.lastUserId !== newUserId) {
                        this.userChangeCount = this.userChangeCount + 1;
                    }

                    this.lastUserId = newUserId;
                }
            );
        },

        componentWillUnmount() {
            if (this.updateLoginCountDisposer) {
                this.updateLoginCountDisposer();
            }

            if (this.updateUserChangeCountDisposer) {
                this.updateUserChangeCountDisposer();
            }
        },

        renderView(route: Route, child: ReactElement<any> | null = null) {
            const {router} = this.props;
            const CurrentView = viewRegistry.get(route.type);
            const viewConfig = viewRegistry.getConfig(route.type);

            // the data of a view, permissions included, belongs to the user who loaded it
            let viewKey = (getViewKeyFromRoute(route, router.attributes) || '') + '__user' + this.userChangeCount;
            if (CurrentView.remountViewOnLogin) {
                viewKey = viewKey + '__' + this.loginCount;
            }

            const element = (
                <CurrentView
                    isRootView={!route.parent}
                    key={viewKey}
                    route={route}
                    router={router}
                >
                    {(props) => child ? React.cloneElement(child, props) : null}
                </CurrentView>
            );

            if (!route.parent) {
                if (!viewConfig.disableDefaultSpacing) {
                    return (
                        <View>
                            {element}
                        </View>
                    );
                }

                return element;
            }

            return this.renderView(route.parent, element);
        },
    },
    setup(self) {
        extendObservable(self, {
            loginCount: 0,
            userChangeCount: 0,
        });
    },
});
