import React from 'react';
import jexl from 'jexl';
import {extendable} from '../../compat/extendable';
import Router, {Route} from '../../services/Router';
import BadgeComponent from '../../components/Badge';
import BadgeStore from './stores/BadgeStore';

type Props = {
    dataPath: string | null | undefined,
    requestParameters: Record<string, any>,
    routeName: string,
    router: Router,
    routerAttributesToRequest: Record<string, any>,
    tabViewRoute: Route,
    visibleCondition: string | null | undefined,
};

type Self = {
    badgeVisible: boolean,
    props: Props,
    store: BadgeStore,
};

export default extendable(function Badge(props: Props, self: Self) {
    const {value} = self.store;

    if (value === null || value === undefined || !self.badgeVisible) {
        return null;
    }

    return <BadgeComponent>{value}</BadgeComponent>;
}, {
    defaultProps: {
        dataPath: null,
        requestParameters: {},
        routerAttributesToRequest: {},
        visibleCondition: null,
    },
    methods: {
        get badgeVisible(): boolean {
            const {
                props: {
                    visibleCondition,
                },
                store: {
                    value,
                },
            } = this;

            if (visibleCondition) {
                return !!jexl.evalSync(visibleCondition, {value});
            }

            return true;
        },

        componentWillUnmount() {
            this.store.destroy();
        },
    },
    setup(self) {
        const {
            router,
            routeName,
            dataPath,
            requestParameters,
            routerAttributesToRequest,
            tabViewRoute,
        } = self.props;

        self.store = new BadgeStore(
            router,
            routeName,
            dataPath,
            requestParameters,
            routerAttributesToRequest,
            tabViewRoute
        );
    },
});
