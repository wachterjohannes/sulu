import {computed, decorate, extendObservable, extendObservable as mockExtendObservable, observable} from 'mobx';
import React from 'react';
import {act, render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ResourceTabs from '../ResourceTabs';
import Router from '../../../services/Router';
import ResourceStore from '../../../stores/ResourceStore';
import {createTestRef} from '../../../utils/TestHelper';
import type {Route} from '../../../services/Router';

// the views read only some of the properties of a route
type PartialRoute = Omit<Partial<Route>, 'children'> & {children?: Array<Partial<Route>>};
const createRoute = (route: PartialRoute): Route => route as Route;

jest.mock('debounce', () => jest.fn((callback) => callback));
jest.mock('../../../components/Loader', () => () => 'loader');

window.ResizeObserver = jest.fn<any, any>(function() {
    this.observe = jest.fn();
    this.disconnect = jest.fn();
});

jest.mock('../../../utils/Translator', () => ({
    translate(key) {
        switch (key) {
            case 'tabTitle1':
                return 'Tab Titel 1';
            case 'tabTitle2':
                return 'Tab Titel 2';
            case 'tabTitle3':
                return 'Tab Titel 3';
            case 'tabTitle4':
                return 'Tab Titel 4';
        }
    },
}));

jest.mock('../../../services/Router', () => jest.fn(function() {
    this.addUpdateRouteHook = jest.fn(function() {
        return jest.fn();
    });

    this.bind = jest.fn();
    this.navigate = jest.fn();
    this.redirect = jest.fn();
    this.route = undefined;

    mockExtendObservable(this, {attributes: {}});
}));

jest.mock('../../../stores/ResourceStore', () => jest.fn());

const resourceStoreInstances: Array<ResourceStore> = [];

beforeEach(() => {
    (ResourceStore as unknown as jest.Mock).mockReset();
    resourceStoreInstances.length = 0;
});

function mockResourceStore(implementation) {
    (ResourceStore as unknown as jest.Mock).mockImplementation(function(this: any, ...args) {
        this.destroy = jest.fn();
        implementation.apply(this, args);
        resourceStoreInstances.push(this);
    });
}

function createResourceTabsRef() {
    return createTestRef();
}

function getTabLabels() {
    return screen.getAllByRole('button').map((button) => button.textContent);
}

test('Should pass the tab title from the ResourceStore as configured in the route', async() => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        extendObservable(this, {data: {}});
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
            titleProperty: 'test1',
        },
        children: [
            {
                name: 'Tab 1',
                options: {
                    tabTitle: 'tabTitle1',
                },
            },
            {
                name: 'Tab 2',
                options: {
                    tabTitle: 'tabTitle2',
                },
            },
        ],
    });

    const router = new Router({});
    router.attributes = {id: 1};
    router.route = route.children[1];

    const children = jest.fn();
    const ref = createResourceTabsRef();
    render(<ResourceTabs ref={ref} route={route} router={router}>{children}</ResourceTabs>);

    act(() => {
        ref.current.resourceStore.data = {test1: 'value1'};
    });

    await waitFor(() => expect(children).toHaveBeenLastCalledWith(
        {locales: undefined, resourceStore: expect.anything(), title: 'value1'}
    ));
});

test('Should not pass the tab title from the ResourceStore if no titleProperty is set', async() => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.loading = false;
        this.load = jest.fn();
        extendObservable(this, {data: {test1: 'value1', test2: 'value2'}});
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            {
                name: 'Tab 1',
                options: {
                    tabTitle: 'tabTitle1',
                },
            },
            {
                name: 'Tab 2',
                options: {
                    tabTitle: 'tabTitle2',
                },
            },
        ],
    });

    const router = new Router({});
    router.attributes = {id: 1};
    router.route = route.children[1];

    const children = jest.fn();

    const ref = createResourceTabsRef();
    render(<ResourceTabs ref={ref} route={route} router={router}>{children}</ResourceTabs>);

    act(() => {
        ref.current.resourceStore.data = {test1: 'value1'};
    });

    await waitFor(() => expect(children).toHaveBeenLastCalledWith(
        {locales: undefined, resourceStore: expect.anything(), title: undefined}
    ));
});

test('Should pass the tab title from the resourceStore as configured in the props to the child component', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.loading = false;
        this.load = jest.fn();
        extendObservable(this, {data: {test1: 'value1', test2: 'value2'}});
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
            titleProperty: 'test1',
        },
        children: [
            {
                name: 'Tab 1',
                options: {
                    tabTitle: 'tabTitle1',
                },
            },
            {
                name: 'Tab 2',
                options: {
                    tabTitle: 'tabTitle2',
                },
            },
        ],
    });

    const router = new Router({});
    router.attributes = {id: 1};
    router.route = route.children[1];

    const children = jest.fn();

    render(
        <ResourceTabs route={route} router={router} titleProperty="test2">
            {children}
        </ResourceTabs>
    );

    expect(children).toHaveBeenCalledWith({
        locales: undefined,
        resourceStore: expect.any(ResourceStore),
        title: 'value2',
    });
});

test('Should not render the tab title on the first tab when tabOrder is defined', async() => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        extendObservable(this, {data: {}});
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
            titleProperty: 'test1',
        },
        children: [
            {
                name: 'Tab 2',
                options: {
                    tabOrder: 2,
                    tabTitle: 'tabTitle2',
                },
            },
            {
                name: 'Tab 1',
                options: {
                    tabOrder: 1,
                    tabTitle: 'tabTitle1',
                },
            },
        ],
    });

    const router = new Router({});
    router.attributes = {id: 1};
    router.route = route.children[1];

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);

    const ref = createResourceTabsRef();
    render(
        <ResourceTabs ref={ref} route={route} router={router}>
            {() => (<Child route={route.children[1]} />)}
        </ResourceTabs>
    );

    act(() => {
        ref.current.resourceStore.data = {test1: 'value1'};
    });

    expect(await screen.findByRole('heading', {name: 'Child'})).toBeInTheDocument();

    expect(screen.queryByRole('heading', {name: 'value1'})).not.toBeInTheDocument();
});

test('Should render the child components after the tabs', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        extendObservable(this, {data: {}});
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            {
                name: 'Tab 1',
                options: {
                    tabTitle: 'tabTitle1',
                },
            },
            {
                name: 'Tab 2',
                options: {
                    tabTitle: 'tabTitle2',
                },
            },
        ],
    });

    const router = new Router({});
    router.attributes = {id: 1};
    router.route = route.children[0];

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);

    render(
        <ResourceTabs isRootView={true} route={route} router={router}>{() => (<Child />)}</ResourceTabs>
    );

    expect(getTabLabels()).toEqual(['Tab Titel 1', 'Tab Titel 2']);
    expect(screen.getByRole('heading', {name: 'Child'})).toBeInTheDocument();
});

test('Should render a loader if resourceStore was not initialized yet', () => {
    mockResourceStore(function(this: any) {
        this.initialized = false;
        this.load = jest.fn();
        extendObservable(this, {data: {}});
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            {
                name: 'Tab 1',
                options: {
                    tabTitle: 'tabTitle1',
                },
            },
            {
                name: 'Tab 2',
                options: {
                    tabTitle: 'tabTitle2',
                },
            },
        ],
    });

    const router = new Router({});
    router.attributes = {id: 1};
    router.route = route.children[0];

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);

    render(<ResourceTabs route={route} router={router}>{() => (<Child />)}</ResourceTabs>);

    expect(screen.getByText('loader')).toBeInTheDocument();
    expect(screen.queryByRole('heading', {name: 'Child'})).not.toBeInTheDocument();
});

test('Should mark the currently active child route as selected tab', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'Tab 1',
        options: {
            tabTitle: 'tabTitle1',
        },
    });
    const childRoute2 = createRoute({
        name: 'Tab 2',
        options: {
            tabTitle: 'tabTitle2',
        },
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
            childRoute2,
        ],
    });

    const router = new Router({});
    router.attributes = {id: 1};
    router.route = route.children[1];

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);

    render(
        <ResourceTabs route={route} router={router}>{() => (<Child route={route.children[1]} />)}</ResourceTabs>
    );

    expect(getTabLabels()).toEqual(['Tab Titel 1', 'Tab Titel 2']);
    expect(screen.getByRole('button', {name: 'Tab Titel 1'})).toBeEnabled();
    expect(screen.getByRole('button', {name: 'Tab Titel 2'})).toBeDisabled();
    expect(screen.getByRole('heading', {name: 'Child'})).toBeInTheDocument();
});

test('Should consider the tabOrder option of the route', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'Tab 1',
        options: {
            tabTitle: 'tabTitle1',
        },
    });
    const childRoute2 = createRoute({
        name: 'Tab 2',
        options: {
            tabOrder: 40,
            tabTitle: 'tabTitle2',
        },
    });
    const childRoute3 = createRoute({
        name: 'Tab 3',
        options: {
            tabTitle: 'tabTitle3',
        },
    });
    const childRoute4 = createRoute({
        name: 'Tab 4',
        options: {
            tabOrder: -10,
            tabTitle: 'tabTitle4',
        },
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
            childRoute2,
            childRoute3,
            childRoute4,
        ],
    });

    const router = new Router({});
    router.attributes = {id: 1};
    router.route = route.children[1];

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);

    render(
        <ResourceTabs route={route} router={router}>{() => (<Child route={route.children[1]} />)}</ResourceTabs>
    );

    expect(getTabLabels()).toEqual(['Tab Titel 4', 'Tab Titel 1', 'Tab Titel 3', 'Tab Titel 2']);
});

test('Should hide tabs which do not match the tab condition', async() => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'Tab 1',
        options: {
            tabCondition: 'test == 1',
            tabTitle: 'tabTitle1',
        },
    });
    const childRoute2 = createRoute({
        name: 'Tab 2',
        options: {
            tabCondition: 'test == 2',
            tabTitle: 'tabTitle2',
        },
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
            childRoute2,
        ],
    });

    const router = new Router({});
    router.attributes = {id: 1};
    router.route = route.children[1];

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);

    const ref = createResourceTabsRef();
    render(
        <ResourceTabs isRootView={true} ref={ref} route={route} router={router}>
            {() => (<Child route={route.children[1]} />)}
        </ResourceTabs>
    );

    act(() => {
        ref.current.resourceStore.data = {test: 1};
    });

    await waitFor(() => expect(getTabLabels()).toEqual(['Tab Titel 1']));

    act(() => {
        ref.current.resourceStore.data.test = 2;
    });

    await waitFor(() => expect(getTabLabels()).toEqual(['Tab Titel 2']));
});

test('Should redirect to first child route if no tab is active by default', async() => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {
            tabTitle: 'tabTitle1',
        },
    });
    const childRoute2 = createRoute({
        name: 'route2',
        options: {
            tabTitle: 'tabTitle2',
        },
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
            childRoute2,
        ],
    });

    const attributes = {
        id: 1,
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = route;

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);
    render(<ResourceTabs route={route} router={router}>{() => (<Child />)}</ResourceTabs>);

    await waitFor(() => expect(router.redirect).toHaveBeenCalledWith('route1', attributes));
});

test('Should redirect to first visible child route if no tab is active', async() => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {
            tabCondition: 'test == 1',
            tabTitle: 'tabTitle1',
        },
    });
    const childRoute2 = createRoute({
        name: 'route2',
        options: {
            tabCondition: 'test == 2',
            tabTitle: 'tabTitle2',
        },
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
            childRoute2,
        ],
    });

    const attributes = {
        id: 1,
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = route;

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);
    const ref = createResourceTabsRef();
    render(<ResourceTabs ref={ref} route={route} router={router}>{() => (<Child />)}</ResourceTabs>);

    act(() => {
        ref.current.resourceStore.data = {test: 2};
    });

    await waitFor(() => expect(router.redirect).toHaveBeenCalledWith('route2', attributes));
});

test('Should redirect to first visible child route if invisible tab is active', async() => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {
            tabCondition: 'test == 1',
            tabTitle: 'tabTitle1',
        },
    });
    const childRoute2 = createRoute({
        name: 'route2',
        options: {
            tabCondition: 'test == 2',
            tabTitle: 'tabTitle2',
        },
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
            childRoute2,
        ],
    });

    const attributes = {
        id: 1,
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = childRoute1;

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);
    const ref = createResourceTabsRef();
    render(<ResourceTabs ref={ref} route={route} router={router}>{() => (<Child />)}</ResourceTabs>);

    act(() => {
        ref.current.resourceStore.data = {test: 2};
    });

    await waitFor(() => expect(router.redirect).toHaveBeenCalledWith('route2', attributes));
});

test('Should redirect to highest prioritized tab if no tab is active', async() => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {
            tabTitle: 'tabTitle1',
        },
    });
    const childRoute2 = createRoute({
        name: 'route2',
        options: {
            tabTitle: 'tabTitle2',
            tabPriority: 100,
        },
    });
    const childRoute3 = createRoute({
        name: 'route3',
        options: {
            tabTitle: 'tabTitle3',
        },
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
            childRoute2,
            childRoute3,
        ],
    });

    const attributes = {
        id: 1,
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = route;

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);
    render(<ResourceTabs route={route} router={router}>{() => (<Child />)}</ResourceTabs>);

    await waitFor(() => expect(router.redirect).toHaveBeenCalledWith('route2', attributes));
});

test('Should not redirect to first child route if resourceStore is not initialized', () => {
    mockResourceStore(function(this: any) {
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {
            tabTitle: 'tabTitle1',
        },
    });
    const childRoute2 = createRoute({
        name: 'route2',
        options: {
            tabTitle: 'tabTitle2',
        },
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
            childRoute2,
        ],
    });

    const attributes = {
        id: 1,
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = route;

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);
    render(<ResourceTabs route={route} router={router}>{() => (<Child />)}</ResourceTabs>);

    expect(screen.getByText('loader')).toBeInTheDocument();
    expect(router.redirect).not.toHaveBeenCalled();
});

test('Should not redirect to first child route if resourceStore is currently loading', () => {
    mockResourceStore(function(this: any) {
        this.initialized = false;
        this.loading = true;
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {
            tabTitle: 'tabTitle1',
        },
    });
    const childRoute2 = createRoute({
        name: 'route2',
        options: {
            tabTitle: 'tabTitle2',
        },
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
            childRoute2,
        ],
    });

    const attributes = {
        id: 1,
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = route;

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);
    render(<ResourceTabs route={route} router={router}>{() => (<Child />)}</ResourceTabs>);

    expect(screen.getByText('loader')).toBeInTheDocument();
    expect(router.redirect).not.toHaveBeenCalled();
});

test('Should not redirect if a tab is already active', () => {
    mockResourceStore(function(this: any) {
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {
            tabTitle: 'tabTitle1',
        },
    });
    const childRoute2 = createRoute({
        name: 'route2',
        options: {
            tabTitle: 'tabTitle2',
        },
    });

    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
            childRoute2,
        ],
    });

    const attributes = {
        id: 1,
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = childRoute1;

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);
    render(<ResourceTabs route={route} router={router}>{() => (<Child />)}</ResourceTabs>);

    expect(router.redirect).not.toHaveBeenCalled();
});

test('Should reload ResourceStore if route is about to change to another child route', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        this.reload = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {},
    });
    const childRoute2 = createRoute({
        name: 'route2',
        options: {},
    });
    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
            childRoute2,
        ],
    });

    const attributes = {
        attribute: 'value',
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = childRoute2;

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);
    const ref = createResourceTabsRef();
    render(<ResourceTabs ref={ref} route={route} router={router}>{() => (<Child />)}</ResourceTabs>);

    (router.addUpdateRouteHook as jest.Mock).mock.calls[1][0](childRoute1, attributes);

    expect(ref.current.resourceStore.reload).toHaveBeenCalledWith();
});

test('Should not reload ResourceStore if route is about to change to same route', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        this.reload = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {},
    });
    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
        ],
    });

    const attributes = {
        attribute: 'value',
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = childRoute1;

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);
    const ref = createResourceTabsRef();
    render(<ResourceTabs ref={ref} route={route} router={router}>{() => (<Child />)}</ResourceTabs>);

    (router.addUpdateRouteHook as jest.Mock).mock.calls[0][0](childRoute1);

    expect(ref.current.resourceStore.reload).not.toHaveBeenCalled();
});

test('Should reload ResourceStore if route is about to change to parent route', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        this.reload = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {},
    });
    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
        ],
    });

    const attributes = {
        attribute: 'value',
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = childRoute1;

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);
    const ref = createResourceTabsRef();
    render(<ResourceTabs ref={ref} route={route} router={router}>{() => (<Child />)}</ResourceTabs>);

    (router.addUpdateRouteHook as jest.Mock).mock.calls[1][0](route);

    expect(ref.current.resourceStore.reload).toHaveBeenCalledWith();
});

test('Should not reload ResourceStore if route is about to change to route outside of tabs', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        this.reload = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {},
    });
    const route1 = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
        ],
    });
    const route2 = {};

    const attributes = {
        attribute: 'value',
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = childRoute1;

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);
    const ref = createResourceTabsRef();
    render(<ResourceTabs ref={ref} route={route1} router={router}>{() => (<Child />)}</ResourceTabs>);

    (router.addUpdateRouteHook as jest.Mock).mock.calls[0][0](route2);

    expect(ref.current.resourceStore.reload).not.toHaveBeenCalledWith();
});

test('Should navigate to child route if tab is clicked', async() => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {},
    });
    const childRoute2 = createRoute({
        name: 'route2',
        options: {},
    });
    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
            childRoute2,
        ],
    });

    const attributes = {
        attribute: 'value',
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = childRoute1;

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);
    const user = userEvent.setup();
    render(<ResourceTabs route={route} router={router}>{() => (<Child />)}</ResourceTabs>);

    await user.click(screen.getByRole('button', {name: 'route2'}));

    expect(router.navigate).toHaveBeenCalledWith('route2', attributes);
});

test('Should navigate to child route if tab is clicked with hidden tabs', async() => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.load = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {
            tabCondition: 'test == 2',
        },
    });
    const childRoute2 = createRoute({
        name: 'route2',
        options: {},
    });
    const childRoute3 = createRoute({
        name: 'route3',
        options: {},
    });
    const route = createRoute({
        options: {
            resourceKey: 'test',
        },
        children: [
            childRoute1,
            childRoute2,
            childRoute3,
        ],
    });

    const attributes = {
        attribute: 'value',
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = childRoute1;

    const Child: React.FC<{route?: Route}> = () => (<h1>Child</h1>);
    const ref = createResourceTabsRef();
    const user = userEvent.setup();
    render(<ResourceTabs ref={ref} route={route} router={router}>{() => (<Child />)}</ResourceTabs>);

    act(() => {
        ref.current.resourceStore.data = {test: 1};
    });

    await waitFor(() => expect(getTabLabels()).toEqual(['route2', 'route3']));

    await user.click(screen.getByRole('button', {name: 'route2'}));

    expect(router.navigate).toHaveBeenCalledWith('route2', attributes);
});

test('Should create a ResourceStore on mount and destroy it on unmount', () => {
    mockResourceStore(function(this: any) {
        this.destroy = jest.fn();
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const route = createRoute({
        children: [],
        options: {
            resourceKey: 'snippets',
        },
    });

    const router = new Router({});
    router.attributes = {id: 5};
    router.route = route;

    (router.addUpdateRouteHook as jest.Mock).mockImplementationOnce(() => jest.fn());
    const {unmount} = render(<ResourceTabs route={route} router={router}>{() => null}</ResourceTabs>);
    const resourceStoreConstructorCall = (ResourceStore as unknown as jest.Mock).mock.calls;
    expect(resourceStoreConstructorCall[0][0]).toEqual('snippets');
    expect(resourceStoreConstructorCall[0][1]).toEqual(5);
    expect(resourceStoreConstructorCall[0][2].locale).not.toBeDefined();

    unmount();
    expect(resourceStoreInstances[0].destroy).toHaveBeenCalled();
});

test('Should create the ResourceStore with the id from the router attribute of the idRouterAttribute option', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const route = createRoute({
        children: [],
        options: {
            idRouterAttribute: 'webspace',
            resourceKey: 'webspace_settings',
        },
    });

    const router = new Router({});
    router.attributes = {webspace: 'sulu_io'};
    router.route = route;

    render(<ResourceTabs route={route} router={router}>{() => null}</ResourceTabs>);
    expect((ResourceStore as unknown as jest.Mock).mock.calls[0][0]).toEqual('webspace_settings');
    expect((ResourceStore as unknown as jest.Mock).mock.calls[0][1]).toEqual('sulu_io');
});

test('Should reload ResourceStore if route changes to another child route with the same idRouterAttribute', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.reload = jest.fn();
        extendObservable(this, {data: {}});
    });

    const childRoute1 = createRoute({
        name: 'route1',
        options: {},
    });
    const childRoute2 = createRoute({
        name: 'route2',
        options: {},
    });
    const route = createRoute({
        options: {
            idRouterAttribute: 'webspace',
            resourceKey: 'webspace_settings',
        },
        children: [
            childRoute1,
            childRoute2,
        ],
    });

    const attributes = {
        webspace: 'sulu_io',
    };

    const router = new Router({});
    router.attributes = attributes;
    router.route = childRoute2;

    const ref = createResourceTabsRef();
    render(<ResourceTabs ref={ref} route={route} router={router}>{() => null}</ResourceTabs>);

    (router.addUpdateRouteHook as jest.Mock).mock.calls[1][0](childRoute1, attributes);

    expect(ref.current.resourceStore.reload).toHaveBeenCalledWith();
});

test('Should create a new ResourceStore if the resourceKey changes', () => {
    mockResourceStore(function(this: any) {
        this.destroy = jest.fn();
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const route = createRoute({
        children: [],
        options: {
            resourceKey: 'snippets',
        },
    });

    const router = new Router({});
    router.attributes = {id: 5};
    router.route = route;

    const {rerender, unmount} = render(<ResourceTabs route={route} router={router}>{() => null}</ResourceTabs>);

    expect(ResourceStore).toHaveBeenLastCalledWith('snippets', 5, {}, {});

    const newRoute = createRoute({
        children: [],
        options: {
            resourceKey: 'contacts',
        },
    });

    rerender(<ResourceTabs route={newRoute} router={router}>{() => null}</ResourceTabs>);

    expect(resourceStoreInstances[0].destroy).toHaveBeenCalled();
    expect(ResourceStore).toHaveBeenLastCalledWith('contacts', 5, {}, {});

    unmount();
});

test('Should not create a new ResourceStore if the resourceKey changes but the router changes to another view', () => {
    mockResourceStore(function(this: any) {
        this.destroy = jest.fn();
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const route = createRoute({
        children: [],
        options: {
            resourceKey: 'snippets',
        },
    });

    const router = new Router({});
    router.attributes = {id: 5};

    const updateRouteHooks: Array<(route: Route) => void> = [];
    (router.addUpdateRouteHook as jest.Mock).mockImplementationOnce((updateRouteHook) => {
        updateRouteHooks.push(updateRouteHook);
        return jest.fn();
    });

    const {rerender, unmount} = render(<ResourceTabs route={route} router={router}>{() => null}</ResourceTabs>);

    expect(ResourceStore).toHaveBeenLastCalledWith('snippets', 5, {}, {});

    const newRoute = createRoute({
        children: [],
        options: {
            resourceKey: 'contacts',
        },
    });

    updateRouteHooks.forEach((updateRouteHook) => updateRouteHook(newRoute));

    rerender(<ResourceTabs route={newRoute} router={router}>{() => null}</ResourceTabs>);

    expect(ResourceStore).not.toHaveBeenCalledWith('contacts', 5, {}, {});

    unmount();
});

test('Should create a new ResourceStore if the ID changes', () => {
    mockResourceStore(function(this: any) {
        this.destroy = jest.fn();
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const route = createRoute({
        children: [],
        options: {
            resourceKey: 'snippets',
        },
    });

    const router = new Router({});
    router.route = route;
    router.attributes = {id: 5};

    (router.addUpdateRouteHook as jest.Mock).mockImplementationOnce(() => jest.fn());
    const {unmount} = render(<ResourceTabs route={route} router={router}>{() => null}</ResourceTabs>);

    expect(ResourceStore).toHaveBeenLastCalledWith('snippets', 5, {}, {});

    act(() => {
        router.attributes = {
            id: 6,
        };
    });

    expect(resourceStoreInstances[0].destroy).toHaveBeenCalled();
    expect(ResourceStore).toHaveBeenLastCalledWith('snippets', 6, {}, {});

    unmount();
});

test('Should load the resource with the form request attributes of the tab about to be opened', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const settingsRoute = createRoute({
        name: 'settings',
        options: {tabOrder: 1},
    });
    const detailsRoute = createRoute({
        name: 'details',
        options: {
            tabOrder: 2,
            tabPriority: 1024,
            routerAttributesToFormRequest: {productId: 'parentId', '0': 'webspace'},
        },
    });
    const route = createRoute({
        children: [settingsRoute, detailsRoute],
        options: {
            resourceKey: 'product_variants',
        },
    });

    const router = new Router({});
    router.route = route;
    router.attributes = {id: 5, productId: 3, webspace: 'sulu_io'};

    const {unmount} = render(<ResourceTabs route={route} router={router}>{() => null}</ResourceTabs>);

    expect(ResourceStore).toHaveBeenLastCalledWith('product_variants', 5, {}, {parentId: 3, webspace: 'sulu_io'});

    act(() => {
        router.attributes = {id: 5, productId: 3, sortColumn: 'title', webspace: 'sulu_io'};
    });

    expect(ResourceStore).toHaveBeenCalledTimes(1);

    unmount();
});

test('Should load the resource with the form request attributes of the tab holding the shown route', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const contentRoute = createRoute({
        name: 'content',
        options: {
            tabPriority: 1024,
            routerAttributesToFormRequest: {productId: 'parentId'},
        },
    });
    const insightsRoute = createRoute({
        name: 'insights',
        options: {},
    });
    const activityRoute = createRoute({
        name: 'activity',
        options: {},
        parent: insightsRoute,
    });
    const route = createRoute({
        children: [contentRoute, insightsRoute],
        options: {
            resourceKey: 'product_variants',
        },
    });

    const router = new Router({});
    router.route = activityRoute;
    router.attributes = {id: 5, productId: 3};

    const {unmount} = render(<ResourceTabs route={route} router={router}>{() => null}</ResourceTabs>);

    expect(ResourceStore).toHaveBeenLastCalledWith('product_variants', 5, {}, {});

    unmount();
});

test('Should take the form request attributes of the tab the tabs redirect to without reloading', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.reload = jest.fn();
        extendObservable(this, {data: {}});
    });

    const detailsRoute = createRoute({
        name: 'details',
        options: {
            tabPriority: 1024,
            routerAttributesToFormRequest: {productId: 'parentId'},
        },
    });
    const settingsRoute = createRoute({
        name: 'settings',
        options: {},
    });
    const route = createRoute({
        children: [detailsRoute, settingsRoute],
        options: {
            resourceKey: 'product_variants',
        },
    });

    const attributes = {id: 5, productId: 3};
    const router = new Router({});
    router.route = route;
    router.attributes = attributes;

    const ref = createResourceTabsRef();
    render(<ResourceTabs ref={ref} route={route} router={router}>{() => null}</ResourceTabs>);

    expect(ResourceStore).toHaveBeenLastCalledWith('product_variants', 5, {}, {parentId: 3});

    (router.addUpdateRouteHook as jest.Mock).mock.calls[1][0](settingsRoute, attributes);

    expect(ref.current.resourceStore.loadOptions).toEqual({});
    expect(ref.current.resourceStore.reload).not.toHaveBeenCalled();
});

test('Should not load the resource with the form request attributes of a tab with its own resourceKey', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const accountRoute = createRoute({
        name: 'account',
        options: {
            resourceKey: 'users',
            routerAttributesToFormRequest: {id: 'contactId'},
        },
    });
    const route = createRoute({
        children: [accountRoute],
        options: {
            resourceKey: 'contacts',
        },
    });

    const router = new Router({});
    router.route = accountRoute;
    router.attributes = {id: 5};

    const {unmount} = render(<ResourceTabs route={route} router={router}>{() => null}</ResourceTabs>);

    expect(ResourceStore).toHaveBeenLastCalledWith('contacts', 5, {}, {});

    unmount();
});

test('Should load the resource with the form request attributes of the route for a tab with an own resourceKey', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const automationRoute = createRoute({
        name: 'automation',
        options: {
            resourceKey: 'tasks',
            routerAttributesToFormRequest: {id: 'entityId'},
        },
    });
    const route = createRoute({
        children: [automationRoute],
        options: {
            resourceKey: 'product_variants',
            routerAttributesToFormRequest: {productId: 'parentId'},
        },
    });

    const router = new Router({});
    router.route = automationRoute;
    router.attributes = {id: 5, productId: 'product-1'};

    const {unmount} = render(<ResourceTabs route={route} router={router}>{() => null}</ResourceTabs>);

    expect(ResourceStore).toHaveBeenLastCalledWith('product_variants', 5, {}, {parentId: 'product-1'});

    unmount();
});

test('Should load the resource with the form request attributes of the route and of the tab', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const detailsRoute = createRoute({
        name: 'details',
        options: {
            routerAttributesToFormRequest: {webspace: 'webspaceKey'},
        },
    });
    const route = createRoute({
        children: [detailsRoute],
        options: {
            resourceKey: 'product_variants',
            routerAttributesToFormRequest: {productId: 'parentId'},
        },
    });

    const router = new Router({});
    router.route = detailsRoute;
    router.attributes = {id: 5, productId: 'product-1', webspace: 'example'};

    const {unmount} = render(<ResourceTabs route={route} router={router}>{() => null}</ResourceTabs>);

    expect(ResourceStore).toHaveBeenLastCalledWith(
        'product_variants',
        5,
        {},
        {parentId: 'product-1', webspaceKey: 'example'}
    );

    unmount();
});

test('Should load the resource with the numeric form request attributes of the route and of the tab', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const detailsRoute = createRoute({
        name: 'details',
        options: {
            routerAttributesToFormRequest: ['webspace'],
        },
    });
    const route = createRoute({
        children: [detailsRoute],
        options: {
            resourceKey: 'product_variants',
            routerAttributesToFormRequest: ['parentId'],
        },
    });

    const router = new Router({});
    router.route = detailsRoute;
    router.attributes = {id: 5, parentId: 'product-1', webspace: 'example'};

    const {unmount} = render(<ResourceTabs route={route} router={router}>{() => null}</ResourceTabs>);

    expect(ResourceStore).toHaveBeenLastCalledWith(
        'product_variants',
        5,
        {},
        {parentId: 'product-1', webspace: 'example'}
    );

    unmount();
});

test('Should reload the resource with the form request attributes of the tab the route changes to', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        this.reload = jest.fn();
        extendObservable(this, {data: {}});
    });

    const detailsRoute = createRoute({
        name: 'details',
        options: {
            routerAttributesToFormRequest: {productId: 'parentId'},
        },
    });
    const settingsRoute = createRoute({
        name: 'settings',
        options: {},
    });
    const route = createRoute({
        children: [detailsRoute, settingsRoute],
        options: {
            resourceKey: 'product_variants',
        },
    });

    const attributes = {id: 5, productId: 3};
    const router = new Router({});
    router.route = detailsRoute;
    router.attributes = attributes;

    const ref = createResourceTabsRef();
    render(<ResourceTabs ref={ref} route={route} router={router}>{() => null}</ResourceTabs>);

    expect(ResourceStore).toHaveBeenLastCalledWith('product_variants', 5, {}, {parentId: 3});

    (router.addUpdateRouteHook as jest.Mock).mock.calls[1][0](settingsRoute, attributes);
    expect(ref.current.resourceStore.loadOptions).toEqual({});
    expect(ref.current.resourceStore.reload).toHaveBeenCalledTimes(1);

    router.route = settingsRoute;
    (router.addUpdateRouteHook as jest.Mock).mock.calls[1][0](detailsRoute, attributes);
    expect(ref.current.resourceStore.loadOptions).toEqual({parentId: 3});
    expect(ref.current.resourceStore.reload).toHaveBeenCalledTimes(2);
});

test('Should create a ResourceStore with locale on mount if locales have been passed in route options', () => {
    mockResourceStore(function(this: any) {
        this.destroy = jest.fn();
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const route = createRoute({
        children: [],
        options: {
            resourceKey: 'snippets',
            locales: ['de', 'en'],
        },
    });

    const router = new Router({});
    router.attributes = {id: 5};
    router.route = route;

    const {unmount} = render(<ResourceTabs route={route} router={router}>{() => null}</ResourceTabs>);
    const resourceStoreConstructorCall = (ResourceStore as unknown as jest.Mock).mock.calls;
    expect(resourceStoreConstructorCall[0][0]).toEqual('snippets');
    expect(resourceStoreConstructorCall[0][1]).toEqual(5);
    expect(resourceStoreConstructorCall[0][2].locale).toBeDefined();

    unmount();
    expect(resourceStoreInstances[0].destroy).toHaveBeenCalled();
});

test('Should create a ResourceStore with locale on mount if locales have been passed as observable array', () => {
    mockResourceStore(function(this: any) {
        this.destroy = jest.fn();
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const route = createRoute({
        children: [],
        options: {
            resourceKey: 'snippets',
            locales: observable(['de', 'en']),
        },
    });

    const router = new Router({});
    router.attributes = {id: 5};
    router.route = route;

    const {unmount} = render(<ResourceTabs route={route} router={router}>{() => null}</ResourceTabs>);
    const resourceStoreConstructorCall = (ResourceStore as unknown as jest.Mock).mock.calls;
    expect(router.bind).toHaveBeenCalled();
    expect(resourceStoreConstructorCall[0][0]).toEqual('snippets');
    expect(resourceStoreConstructorCall[0][1]).toEqual(5);
    expect(resourceStoreConstructorCall[0][2].locale).toBeDefined();

    unmount();
    expect(resourceStoreInstances[0].destroy).toHaveBeenCalled();
});

test('Should pass the ResourceStore and locales to child components', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const locales = observable(['de', 'en']);
    const route = createRoute({
        children: [],
        options: {
            resourceKey: 'snippets',
            locales,
        },
    });

    const router = new Router({});
    router.attributes = {id: 5};
    router.route = route;

    const ChildComponent = jest.fn<any, [any]>(() => null);
    const ref = createResourceTabsRef();
    render(
        <ResourceTabs
            locales={[]}
            ref={ref}
            route={route}
            router={router}
        >
            {(props) => (<ChildComponent {...props} />)}
        </ResourceTabs>
    );

    expect(ChildComponent.mock.calls[0][0].resourceStore).toBe(ref.current.resourceStore);
    expect(ChildComponent.mock.calls[0][0].locales).toBe(locales);
});

test('Should pass locales from route options instead of props to child components', () => {
    mockResourceStore(function(this: any) {
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const route = createRoute({
        children: [],
        options: {
            resourceKey: 'snippets',
            locales: ['de', 'en'],
        },
    });
    const router: any = {
        addUpdateRouteHook: jest.fn(() => jest.fn()),
        attributes: {
            id: 5,
        },
        bind: jest.fn(),
        route,
    };

    const ChildComponent = jest.fn<any, [any]>(() => null);
    const ref = createResourceTabsRef();
    render(
        <ResourceTabs locales={['fr', 'nl']} ref={ref} route={route} router={router}>
            {(props) => (<ChildComponent {...props} />)}
        </ResourceTabs>
    );

    expect(ChildComponent.mock.calls[0][0].resourceStore).toBe(ref.current.resourceStore);
    expect(ChildComponent.mock.calls[0][0].locales).toEqual(['de', 'en']);
});

test('Should call the overridden title of a subclass', () => {
    const overrideSpy = jest.fn();

    class ExtendedResourceTabs extends ResourceTabs {
        get title() {
            overrideSpy();

            return 'overridden title';
        }
    }
    // computed values have to be overridden by computed values, like with the class components
    decorate(ExtendedResourceTabs, {title: computed});

    mockResourceStore(function(this: any) {
        this.initialized = true;
        extendObservable(this, {data: {}});
    });

    const route = createRoute({children: [], options: {resourceKey: 'snippets'}});
    const children = jest.fn();
    const router = new Router({});
    router.attributes = {id: 5};
    router.route = route;

    render(<ExtendedResourceTabs route={route} router={router}>{children}</ExtendedResourceTabs>);

    expect(overrideSpy).toHaveBeenCalled();
    expect(children.mock.calls[0][0].title).toEqual('overridden title');
});
