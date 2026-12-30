import Router, {Route} from '../../services/Router';
import type {Component, ReactElement} from 'react';
import type {AttributeMap} from '../../services/Router';

export type ViewProps = {
    children?: (arg0?: Record<string, any> | null | undefined) => ReactElement<any> | null,
    isRootView?: boolean,
    route: Route,
    router: Router,
};

interface GetDerivedRouteAttributesInterface {
    readonly getDerivedRouteAttributes?: (route: Route, attributes: AttributeMap) => Record<string, any>,
}

interface RemountViewOnLoginInterface {
    readonly remountViewOnLogin?: boolean,
}

export type View = Class<Component<ViewProps & any>> & GetDerivedRouteAttributesInterface & RemountViewOnLoginInterface;

export type ViewConfig = {
    disableDefaultSpacing?: boolean,
    fullscreen?: boolean,
};
