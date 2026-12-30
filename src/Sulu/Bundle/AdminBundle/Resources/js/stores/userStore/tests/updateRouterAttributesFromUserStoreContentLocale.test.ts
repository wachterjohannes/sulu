import updateRouterAttributesFromUserStoreContentLocale from '../updateRouterAttributesFromUserStoreContentLocale';
import {Route} from '../../../services/Router';
import userStore from '../userStore';

jest.mock('../userStore', () => ({}));

test('Should not update locale attribute when route is not localized', () => {
    // @ts-ignore
    userStore.contentLocale = 'fr';

    const unlocalizedRoute = new Route({
        name: 'unlocalized_route',
        path: '/example',
        type: 'example',
    });

    const attributes = updateRouterAttributesFromUserStoreContentLocale(unlocalizedRoute, {});

    expect(attributes.locale).toBe(undefined);
});

test('Should not update locale attribute when locale was explicit set', () => {
    // @ts-ignore
    userStore.contentLocale = 'fr';

    const localizedRoute = new Route({
        name: 'localized_route',
        options: {
            locales: ['en', 'de', 'fr'],
        },
        path: '/:locale/example',
        type: 'example',
    });

    const attributes = updateRouterAttributesFromUserStoreContentLocale(localizedRoute, {
        locale: 'de',
    });

    expect(attributes.locale).toBe('de');
});

test('Should not update locale attribute when user store locale is not available for current route', () => {
    // @ts-ignore
    userStore.contentLocale = 'ru';

    const localizedRoute = new Route({
        name: 'localized_route',
        options: {
            locales: ['en', 'de', 'fr'],
        },
        path: '/:locale/example',
        type: 'example',
    });

    const attributes = updateRouterAttributesFromUserStoreContentLocale(localizedRoute, {});

    expect(attributes.locale).toBe(undefined);
});

test('Should update locale attribute from user store when not explicit set', () => {
    // @ts-ignore
    userStore.contentLocale = 'fr';

    const localizedRoute = new Route({
        name: 'localized_route',
        options: {
            locales: ['en', 'de', 'fr'],
        },
        path: '/:locale/example',
        type: 'example',
    });

    const attributes = updateRouterAttributesFromUserStoreContentLocale(localizedRoute, {});

    expect(attributes.locale).toBe('fr');
});

test('Should update locale attribute from user store when view does not define specified locales', () => {
    // @ts-ignore
    userStore.contentLocale = 'es';

    const localizedRouteWithoutDefaultLocales = new Route({
        name: 'localized_route_without_locales_defined',
        path: '/:locale/example',
        type: 'example',
    });

    const attributes = updateRouterAttributesFromUserStoreContentLocale(localizedRouteWithoutDefaultLocales, {});

    expect(attributes.locale).toBe('es');
});
