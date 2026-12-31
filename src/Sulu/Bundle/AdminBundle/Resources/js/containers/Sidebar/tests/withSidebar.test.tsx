import React from 'react';
import {extendObservable, observable} from 'mobx';
import {render, screen} from '@testing-library/react';
import {extendable} from '../../../compat/extendable';
import sidebarStore from '../stores/sidebarStore';
import viewRendererContext from '../../ViewRenderer/viewRendererContext';
import withSidebar from '../withSidebar';

jest.mock('../stores/sidebarStore', () => ({
    setConfig: jest.fn(),
    clearConfig: jest.fn(),
}));

function createRouter(updateRouteHookDisposer: () => void = jest.fn()) {
    return {
        addUpdateRouteHook: jest.fn().mockReturnValue(updateRouteHookDisposer),
        attributes: {},
        route: {
            name: 'route1',
        },
    };
}

test('Pass props to rendered component', () => {
    const Component = class Component extends React.Component<any> {
        render() {
            return <h1>{this.props.title}</h1>;
        }
    };

    const ComponentWithSidebar = withSidebar(Component, () => {
        return null;
    });

    const {asFragment} = render(<ComponentWithSidebar router={createRouter()} title="Test" />);

    expect(asFragment()).toMatchSnapshot();
});

test('Bind sidebar method to component instance', () => {
    const Component = class Component extends React.Component<any> {
        sidebarView = 'preview';

        render() {
            return <h1>Test</h1>;
        }
    };

    const ComponentWithSidebar = withSidebar(Component, function() {
        return {
            view: this.sidebarView,
        };
    });

    const router = createRouter();

    render(<ComponentWithSidebar router={router} />);
    expect(sidebarStore.setConfig).toHaveBeenCalledWith({
        view: 'preview',
    });
});

test('Call life-cycle events of rendered component', () => {
    const componentWillUnmountSpy = jest.fn();
    const Component = class Component extends React.Component<any> {
        componentWillUnmount = componentWillUnmountSpy;

        render() {
            return <h1>Test</h1>;
        }
    };

    const ComponentWithSidebar = withSidebar(Component, () => {
        return null;
    });

    const router = createRouter();

    const {unmount} = render(<ComponentWithSidebar router={router} />);
    expect(screen.getByText('Test')).toBeInTheDocument();

    unmount();
    expect(componentWillUnmountSpy).toHaveBeenCalled();
});

test('Reset config of toolbarStore when component is unmounted', () => {
    const Component = class Component extends React.Component<any> {
        render = jest.fn();
    };

    const ComponentWithToolbar = withSidebar(Component, () => ({view: 'test1'}));

    const updateRouteHookDisposer = jest.fn();
    const router = createRouter(updateRouteHookDisposer);

    const {unmount} = render(<ComponentWithToolbar router={router} />);
    expect(sidebarStore.setConfig).toHaveBeenCalledWith({view: 'test1'});

    unmount();
    expect(updateRouteHookDisposer).toHaveBeenCalledWith();
    expect(sidebarStore.clearConfig).toHaveBeenCalledWith();
});

test('Dispose toolbar when a new view is rendered', () => {
    const Component = class Component extends React.Component<any> {
        render = jest.fn();
    };

    const config = extendObservable({}, {view: 'test1'});
    const ComponentWithSidebar = withSidebar(Component, () => ({view: config.view}));

    const router = createRouter();

    render(<ComponentWithSidebar router={router} />);
    expect(sidebarStore.setConfig).toHaveBeenLastCalledWith({view: 'test1'});

    config.view = 'test2';
    expect(sidebarStore.setConfig).toHaveBeenLastCalledWith({view: 'test2'});

    router.addUpdateRouteHook.mock.calls[0][0]();
    config.view = 'test3';
    expect(sidebarStore.setConfig).toHaveBeenLastCalledWith({view: 'test2'});
});

test('Recall sidebar-function when changing observable', () => {
    let componentInstance: any = null;
    class Component extends React.Component<any> {
        @observable sidebarView = 'preview';

        componentDidMount() {
            componentInstance = this;
        }

        render() {
            return <h1>Test</h1>;
        }
    }

    const ComponentWithSidebar = withSidebar(Component, function() {
        return {view: this.sidebarView};
    });

    const router = createRouter();

    render(<ComponentWithSidebar router={router} />);

    expect(sidebarStore.setConfig).toHaveBeenCalledWith({
        view: 'preview',
    });

    componentInstance.sidebarView = 'test';
    expect(sidebarStore.setConfig).toHaveBeenCalledWith({
        view: 'test',
    });
});

test('Should call sidebar function with "this" for core components and their subclasses', () => {
    const Core = extendable(function Core(props: {router: any}, self: {label: string}) {
        return <h1>{self.label}</h1>;
    }, {
        setup(self) {
            self.label = 'core';
        },
    });

    class Extension extends Core {
        label = 'extension';
    }

    const sidebar = function(this: {label: string}): any {
        return {view: this.label};
    };

    const CoreWithSidebar = withSidebar(Core, sidebar);
    const ExtensionWithSidebar = withSidebar(Extension, sidebar);

    class ExtendedCoreWithSidebar extends CoreWithSidebar {
        label = 'extended sidebar';
    }

    [
        [CoreWithSidebar, 'core'] as const,
        [ExtensionWithSidebar, 'extension'] as const,
        [ExtendedCoreWithSidebar, 'extended sidebar'] as const,
    ].forEach(([Component, label]) => {
        const {unmount} = render(<Component router={createRouter()} />);

        expect(screen.getByText(label)).toBeInTheDocument();
        expect(sidebarStore.setConfig).toHaveBeenLastCalledWith({view: label});

        jest.mocked(sidebarStore.clearConfig).mockClear();
        unmount();
        expect(sidebarStore.clearConfig).toHaveBeenCalledTimes(1);
    });
});

test('Leave the sidebar untouched if the view renderer has no sidebar', () => {
    const Component = class Component extends React.Component<any> {
        render = jest.fn();
    };

    const ComponentWithSidebar = withSidebar(Component, () => ({view: 'test1'}));

    const router = createRouter();

    const {unmount} = render(
        <viewRendererContext.Provider value={{sidebarAvailable: false, toolbarStoreKey: 'overlay'}}>
            <ComponentWithSidebar router={router} />
        </viewRendererContext.Provider>
    );

    unmount();

    expect(sidebarStore.setConfig).not.toHaveBeenCalled();
    expect(sidebarStore.clearConfig).not.toHaveBeenCalled();
    expect(router.addUpdateRouteHook).not.toHaveBeenCalled();
});
