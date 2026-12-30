function createRoute(
    options?: Record<string, any> = {},
    attributes?: Record<string, any> = {},
    children?: Array<Record<string, any>> = [],
    overrides?: Record<string, any> = {}
) {
    return {
        attributes,
        children,
        options,
        ...overrides,
    };
}

function createRouterMock(options?: Record<string, any> = {}) {
    const route = options.route || createRoute(options.routeOptions || {});

    return {
        addUpdateRouteHook: jest.fn().mockReturnValue(jest.fn()),
        attributes: options.attributes || {},
        bind: jest.fn(),
        navigate: jest.fn(),
        redirect: jest.fn(),
        route,
        ...options.overrides,
    };
}

export {
    createRoute,
    createRouterMock,
};
