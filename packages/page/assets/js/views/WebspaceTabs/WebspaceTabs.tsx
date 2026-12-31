import React from 'react';
import {action, intercept, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {userStore} from 'sulu-admin-bundle/stores';
import {Tabs} from 'sulu-admin-bundle/views';
import {Route} from 'sulu-admin-bundle/services';
import WebspaceSelect from '../../components/WebspaceSelect';
import webspaceStore from '../../stores/webspaceStore';
import webspaceTabsStyles from './webspaceTabs.scss';
import type {Webspace} from '../../stores/webspaceStore/types';
import type {AttributeMap} from 'sulu-admin-bundle/services';
import type {ViewProps} from 'sulu-admin-bundle/containers';
import type {IObservableValue} from 'mobx';

const USER_SETTING_PREFIX = 'sulu_page.webspace_tabs';
const USER_SETTING_WEBSPACE = [USER_SETTING_PREFIX, 'webspace'].join('.');

type Self = {
    webspaceKey: IObservableValue<string | undefined>,
    webspaceDisposer: () => void,
    bindWebspaceToRouterDisposer: () => void,
    get webspace(): Webspace,
    bindWebspaceToRouter: () => boolean,
    handleWebspaceChange: (value: string) => void,
};

export default extendable(function WebspaceTabs(props: ViewProps, self: Self) {
    return (
        <Tabs
            {...props}
            childrenProps={{webspace: self.webspace, webspaceKey: self.webspaceKey}}
            header={
                <div className={webspaceTabsStyles.webspaceSelect}>
                    <WebspaceSelect onChange={self.handleWebspaceChange} value={self.webspaceKey.get()!}>
                        {webspaceStore.grantedWebspaces.map((webspace: Webspace) => (
                            <WebspaceSelect.Item key={webspace.key} value={webspace.key}>
                                {webspace.name}
                            </WebspaceSelect.Item>
                        ))}
                    </WebspaceSelect>
                </div>
            }
        />
    );
}, {
    statics: {
        getDerivedRouteAttributes(route: Route, attributes: AttributeMap) {
            const webspace = attributes.webspace
                ? attributes.webspace
                : userStore.getPersistentSetting(USER_SETTING_WEBSPACE);

            return {webspace};
        },
    },
    setup(self) {
        self.webspaceKey = observable.box();

        self.bindWebspaceToRouter = () => {
            const {router} = self.props;
            router.bind('webspace', self.webspaceKey);

            return true;
        };

        self.handleWebspaceChange = action((value) => {
            self.webspaceKey.set(value);
        });

        const {router} = self.props;

        self.bindWebspaceToRouter();

        self.webspaceDisposer = intercept(self.webspaceKey, (change) => {
            if (!change.newValue) {
                return change;
            }

            userStore.setPersistentSetting(USER_SETTING_WEBSPACE, change.newValue);
            return change;
        });

        self.bindWebspaceToRouterDisposer = router.addUpdateRouteHook(self.bindWebspaceToRouter);
    },
    methods: {
        get webspace(): Webspace {
            return webspaceStore.getWebspace(this.webspaceKey.get()!);
        },

        componentWillUnmount() {
            this.bindWebspaceToRouterDisposer();
            this.webspaceDisposer();
        },
    },
});
