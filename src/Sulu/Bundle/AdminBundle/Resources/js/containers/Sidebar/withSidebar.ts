import {autorun} from 'mobx';
import log from 'loglevel';
import {withLifecycle} from '../../compat/extendable';
import {getViewKeyFromRoute} from '../../services/Router';
import {buildHocDisplayName} from '../../utils/react';
import viewRendererContext from '../ViewRenderer/viewRendererContext';
import sidebarStore from './stores/sidebarStore';
import type {SidebarConfig} from './types';
import type {ComponentType} from 'react';

const UPDATE_ROUTE_HOOK_PRIORITY = 1024;

/** The sidebar function is called with the instance of the component as "this". */
export default function withSidebar<C extends ComponentType<any>>(
    Component: C,
    sidebar: (this: C extends abstract new (...args: any[]) => infer I ? I : any) => SidebarConfig | null | undefined
): C {
    const displayName = buildHocDisplayName('withSidebar', Component);

    return Object.assign(withLifecycle(Component, {
        mount(self) {
            if (!self.context.sidebarAvailable) {
                return;
            }

            const {router} = self.props;

            const sidebarDisposer = autorun(() => {
                const sidebarConfig = sidebar.call(self);
                if (!sidebarConfig) {
                    sidebarStore.clearConfig();

                    return;
                }

                sidebarStore.setConfig(sidebarConfig);

                log.info(displayName + ' configured sidebar', sidebarConfig);
            });

            self.sidebarRouteHookDisposer = router.addUpdateRouteHook((newRoute, newAttributes) => {
                const {attributes: oldAttributes, route: oldRoute} = router;
                if (getViewKeyFromRoute(newRoute, newAttributes) !== getViewKeyFromRoute(oldRoute, oldAttributes)) {
                    sidebarDisposer();
                }

                return true;
            }, UPDATE_ROUTE_HOOK_PRIORITY);
        },
        unmount(self) {
            if (!self.context.sidebarAvailable) {
                return;
            }

            self.sidebarRouteHookDisposer();
            sidebarStore.clearConfig();
        },
    }), {contextType: viewRendererContext, displayName});
}
