import {autorun} from 'mobx';
import log from 'loglevel';
import {withLifecycle} from '../../compat/extendable';
import {getViewKeyFromRoute} from '../../services/Router';
import {buildHocDisplayName} from '../../utils/react';
import viewRendererContext from '../ViewRenderer/viewRendererContext';
import toolbarStorePool, {DEFAULT_STORE_KEY} from './stores/toolbarStorePool';
import type {ToolbarConfig} from './types';
import type {ComponentType} from 'react';

const UPDATE_ROUTE_HOOK_PRIORITY = 1024;

/** The toolbar function is called with the instance of the component as "this". */
export default function withToolbar<C extends ComponentType<any>>(
    Component: C,
    toolbar: (this: C extends abstract new (...args: any[]) => infer I ? I : any) => ToolbarConfig,
    toolbarStoreKey: string = DEFAULT_STORE_KEY
): C {
    const displayName = buildHocDisplayName('withToolbar', Component);
    // the default store is the one of the page, so an overlay replaces it with its own one
    // not a method, because wrapping a component twice would override it with the one of the outer layer
    const getStoreKey = (contextStoreKey: string | null | undefined): string => toolbarStoreKey === DEFAULT_STORE_KEY
        ? contextStoreKey || DEFAULT_STORE_KEY
        : toolbarStoreKey;

    return Object.assign(withLifecycle(Component, {
        mount(self) {
            const {router} = self.props;
            const storeKey = getStoreKey(self.context.toolbarStoreKey);

            const toolbarDisposer = self.withToolbarDisposer = autorun(() => {
                const toolbarConfig = toolbar.call(self);
                toolbarStorePool.setToolbarConfig(storeKey, toolbarConfig);
                log.info(displayName + ' configured toolbar "' + storeKey + '"', toolbarConfig);
            });

            self.updateRouteHookDisposer = router.addUpdateRouteHook((newRoute, newAttributes) => {
                const {attributes: oldAttributes, route: oldRoute} = router;
                if (getViewKeyFromRoute(newRoute, newAttributes) !== getViewKeyFromRoute(oldRoute, oldAttributes)) {
                    toolbarDisposer();
                }

                return true;
            }, UPDATE_ROUTE_HOOK_PRIORITY);
        },
        unmount(self) {
            self.updateRouteHookDisposer();
            if (self.withToolbarDisposer) {
                self.withToolbarDisposer();
            }

            toolbarStorePool.setToolbarConfig(getStoreKey(self.context.toolbarStoreKey), {});
        },
    }), {contextType: viewRendererContext, displayName});
}
