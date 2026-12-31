import React from 'react';
import {render, screen, waitFor} from '@testing-library/react';
import SymfonyRouting from 'fos-jsrouting/router';
import Router from '../../../services/Router';
import Requester from '../../../services/Requester';
import Badge from '../Badge';

jest.mock('../../../services/Requester', () => ({
    get: jest.fn(),
}));

Requester.handleResponseHooks = [];

const tabViewRoute: any = {};

jest.mock('../../../services/Router', () => jest.fn(function() {
    this.attributes = {
        id: 5,
        locale: 'en',
    };

    this.route = {
        parent: tabViewRoute,
    };
}));

test('Should create new BadgeStore', async() => {
    const router = new Router({});

    const promise = Promise.resolve({data: 'foo'});
    (Requester.get as jest.Mock).mockReturnValue(promise);
    Requester.handleResponseHooks = [];
    jest.mocked(SymfonyRouting.generate).mockReturnValue('badge-url');

    const {unmount} = render(
        <Badge
            dataPath="/data"
            requestParameters={{
                limit: 0,
            }}
            routeName="foo"
            router={router}
            routerAttributesToRequest={{
                id: 'entityId',
                locale: 'locale',
            }}
            tabViewRoute={tabViewRoute}
            visibleCondition="value != 0"
        />
    );

    expect(SymfonyRouting.generate).toHaveBeenCalledWith('foo', {
        entityId: 5,
        limit: 0,
        locale: 'en',
    });
    expect(Requester.get).toHaveBeenCalledWith('badge-url');
    expect(Requester.handleResponseHooks).toHaveLength(1);
    expect(await screen.findByText('foo')).toBeInTheDocument();

    unmount();

    expect(Requester.handleResponseHooks).toHaveLength(0);
});

test('Should pass correct props to badge component', async() => {
    const router = new Router({});

    const promise = Promise.resolve('hello');
    (Requester.get as jest.Mock).mockReturnValue(promise);
    Requester.handleResponseHooks = [];
    jest.mocked(SymfonyRouting.generate).mockReturnValue('badge-url');

    render(
        <Badge
            dataPath={null}
            requestParameters={{
                limit: 0,
            }}
            routeName="foo"
            router={router}
            routerAttributesToRequest={{
                id: 'entityId',
                locale: 'locale',
            }}
            tabViewRoute={tabViewRoute}
            visibleCondition="value != 0"
        />
    );

    expect(await screen.findByText('hello')).toBeInTheDocument();
});

test('Should not render Badge component if visibleCondition fails', async() => {
    const router = new Router({});

    const promise = Promise.resolve({data: 0});
    (Requester.get as jest.Mock).mockReturnValue(promise);
    Requester.handleResponseHooks = [];
    jest.mocked(SymfonyRouting.generate).mockReturnValue('badge-url');

    render(
        <Badge
            dataPath="/data"
            requestParameters={{
                limit: 0,
            }}
            routeName="foo"
            router={router}
            routerAttributesToRequest={{
                id: 'entityId',
                locale: 'locale',
            }}
            tabViewRoute={tabViewRoute}
            visibleCondition="value != 0"
        />
    );

    await waitFor(() => expect(promise).resolves.toEqual({data: 0}));

    expect(screen.queryByText('0')).not.toBeInTheDocument();
});

test('Should use "badgeVisible" overridden by a subclass', async() => {
    const promise = Promise.resolve({data: 'foo'});
    (Requester.get as jest.Mock).mockReturnValue(promise);
    Requester.handleResponseHooks = [];
    jest.mocked(SymfonyRouting.generate).mockReturnValue('badge-url');

    const spy = jest.fn().mockReturnValue(false);
    class ExtendedBadge extends Badge {}
    Object.defineProperty(ExtendedBadge.prototype, 'badgeVisible', {get: spy});

    render(
        <ExtendedBadge
            dataPath="/data"
            requestParameters={{}}
            routeName="foo"
            router={new Router({})}
            routerAttributesToRequest={{}}
            tabViewRoute={tabViewRoute}
            visibleCondition={null}
        />
    );

    await waitFor(() => expect(spy).toHaveBeenCalled());
    await promise;

    expect(screen.queryByText('foo')).not.toBeInTheDocument();
});
