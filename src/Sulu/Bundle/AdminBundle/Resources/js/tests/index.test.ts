import {startAdmin} from '../index';

jest.mock('../services/Router/createHashHistory', () => ({
    ...jest.requireActual('../services/Router/createHashHistory'),
    __esModule: true,
    default: jest.fn(() => ({
        listen: jest.fn(),
        location: {pathname: '/', search: ''},
        push: jest.fn(),
        replace: jest.fn(),
    })),
}));

jest.mock('../services/initializer', () => ({
    addUpdateConfigHook: jest.fn(),
    initialize: jest.fn(() => Promise.resolve()),
}));

test('Elements of the administration should exist as soon as it was started', () => {
    (global as any).SULU_ADMIN_BUILD_VERSION = undefined;
    document.body.innerHTML = '<div id="application"></div>';
    const element: any = document.getElementById('application');
    element.dataset.config = JSON.stringify({
        endpoints: {},
        fallbackLocale: 'en',
        initialLoginState: false,
        translations: ['en'],
    });

    startAdmin();

    expect(element.children.length).toBeGreaterThan(0);
});
