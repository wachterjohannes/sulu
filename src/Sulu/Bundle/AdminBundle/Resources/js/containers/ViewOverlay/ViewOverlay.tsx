import React from 'react';
import {computed, decorate, toJS} from 'mobx';
import {extendable} from '../../compat/extendable';
import Overlay from '../../components/Overlay';
import Router, {getViewKeyFromRoute, Route} from '../../services/Router';
import createMemoryHistory from '../../services/Router/createMemoryHistory';
import {translate} from '../../utils/Translator';
import Toolbar, {ToolbarSnackbars} from '../Toolbar';
import toolbarStorePool from '../Toolbar/stores/toolbarStorePool';
import ViewRenderer, {updateRouterAttributesFromView} from '../ViewRenderer';
import type {Size} from '../../components/Overlay/types';
import type {AttributeMap, UpdateRouteMethod} from '../../services/Router/types';

type Props = {
    attributes: AttributeMap,
    onClose: () => void,
    parentRouter: Router,
    route: string,
    size?: Size,
    title: string,
};

interface ViewOverlaySelf {
    router: Router,
    toolbarStoreKey: string,
    parentRouteHookDisposer: () => void,
    leavingParentRoute: boolean,
    readonly closeSuccessMessage: string | undefined,
    getLocaleAttributes: (route: Route) => AttributeMap,
    closeOnNavigationToBackView: (newRoute?: Route | null | undefined) => boolean,
    checkViewsBeforeParentNavigation: (
        newRoute?: Route | null | undefined,
        newAttributes?: AttributeMap | null | undefined,
        updateRouteMethod?: UpdateRouteMethod | null | undefined
    ) => boolean,
    runCloseHooks: (close: () => void) => boolean,
    handleClose: () => void,
}

// the priority of the form dirty warning, so it runs before ViewRenderer and withToolbar react to the navigation
const PARENT_ROUTE_HOOK_PRIORITY = 2048;

// Closing runs the update route hooks with this route, so a view can veto it as it vetoes a navigation away,
// e.g. the form with its dirty warning, which then calls the passed method to close after all.
const CLOSE_ROUTE = new Route({name: 'sulu_admin.view_overlay_close', path: '', type: ''});

// the keys ViewRenderer gives a view and its parents, the view is mounted anew if one of them changes
function getViewKeys(route: Route | null | undefined, attributes: AttributeMap | null | undefined): string {
    return route ? getViewKeys(route.parent, attributes) + '/' + String(getViewKeyFromRoute(route, attributes)) : '';
}

// Overlays are modal, so each nesting depth has one open at a time and reuses the toolbar store of that depth.
let openOverlayCount = 0;

const ViewOverlay = extendable(function ViewOverlay({size, title}: Props, self: ViewOverlaySelf) {
    const toolbarStore = toolbarStorePool.getStore(self.toolbarStoreKey);

    return (
        <Overlay
            closeSuccessMessage={self.closeSuccessMessage}
            onClose={self.handleClose}
            open={true}
            size={size}
            snackbar={<ToolbarSnackbars toolbarStore={toolbarStore} />}
            title={title}
            toolbar={<Toolbar behaviour="overlay" storeKey={self.toolbarStoreKey} />}
        >
            {!!self.router.route &&
                <ViewRenderer
                    router={self.router}
                    sidebarAvailable={false}
                    toolbarStoreKey={self.toolbarStoreKey}
                />
            }
        </Overlay>
    );
}, {
    setup(self) {
        self.leavingParentRoute = false;

        // The main router fills in an omitted locale from the content locale of the user. The overlay has its own
        // locale, so views navigating without one (e.g. after creating a copy) keep the one of the overlay.
        self.getLocaleAttributes = (route) => {
            const locale = self.router.attributes && self.router.attributes.locale;
            const locales = toJS(route.options.locales);

            if (!locale || !route.availableAttributes.includes('locale') || (locales && !locales.includes(locale))) {
                return {};
            }

            return {locale};
        };

        // Actions like delete leave the form for its list with the back view. The overlay has no place for the list,
        // so it closes instead.
        self.closeOnNavigationToBackView = (newRoute) => {
            const {route} = self.router;

            if (route && newRoute && route.options.backView && newRoute.name === route.options.backView) {
                self.props.onClose();

                return false;
            }

            return true;
        };

        // A navigation of the parent router, e.g. the back button of the browser, removes the view the overlay is part
        // of and the overlay with it, so the views of the overlay have to agree as they do for closing it.
        self.checkViewsBeforeParentNavigation = (newRoute, newAttributes, updateRouteMethod) => {
            const {parentRouter} = self.props;

            // without a route the window is closed, which the own router of the overlay listens to itself
            if (self.leavingParentRoute || !newRoute || !updateRouteMethod) {
                return true;
            }

            // the tabs around the view reload for another id and remove it while they do so
            const keepsView = getViewKeys(newRoute, newAttributes)
                === getViewKeys(parentRouter.route, parentRouter.attributes)
                && newAttributes?.id === parentRouter.attributes.id;

            if (keepsView) {
                return true;
            }

            return self.runCloseHooks(() => {
                self.leavingParentRoute = true;
                updateRouteMethod(newRoute.name, newAttributes || {});
                self.leavingParentRoute = false;
            });
        };

        self.handleClose = () => {
            const {onClose} = self.props;
            const closeOverlay = () => onClose();

            if (self.runCloseHooks(closeOverlay)) {
                onClose();
            }
        };

        const {attributes, parentRouter, route} = self.props;

        openOverlayCount++;
        self.toolbarStoreKey = 'sulu_admin.view_overlay_' + openOverlayCount;
        if (!toolbarStorePool.hasStore(self.toolbarStoreKey)) {
            toolbarStorePool.createStore(self.toolbarStoreKey);
        }

        self.router = new Router(createMemoryHistory());
        self.router.addUpdateAttributesHook(updateRouterAttributesFromView);
        self.router.addUpdateAttributesHook(self.getLocaleAttributes);
        self.router.addUpdateRouteHook(self.closeOnNavigationToBackView);
        self.router.navigate(route, attributes);

        self.parentRouteHookDisposer = parentRouter.addUpdateRouteHook(
            self.checkViewsBeforeParentNavigation,
            PARENT_ROUTE_HOOK_PRIORITY
        );
    },
    methods: {
        runCloseHooks(close: () => void): boolean {
            return this.router.sortedUpdateRouteHooks.every((hook) => hook(CLOSE_ROUTE, {}, close));
        },

        componentWillUnmount() {
            this.parentRouteHookDisposer();
            this.router.destroy();
            openOverlayCount--;
        },

        get closeSuccessMessage(): string | undefined {
            return toolbarStorePool.getStore(this.toolbarStoreKey).showSuccess
                ? translate('sulu_admin.success')
                : undefined;
        },
    },
});

decorate(ViewOverlay, {
    closeSuccessMessage: computed,
});

export default ViewOverlay;
