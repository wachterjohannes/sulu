
const methods = ['trace', 'debug', 'log', 'info', 'warn', 'error'];

function load(path: string) {
    let log: any;
    jest.isolateModules(() => {
        const loadedModule = jest.requireActual(path);
        log = loadedModule.default || loadedModule;
    });

    return log;
}

function clearCookies() {
    for (const cookie of document.cookie.split('; ')) {
        document.cookie = cookie.split('=')[0] + '=; expires=Thu, 01 Jan 1970 00:00:00 UTC';
    }
}

/** Runs the callback with one implementation and returns everything that can be noticed from outside. */
function record(path: string, callback: (log: any, add: (value: any) => void) => void) {
    const events: Array<any> = [];
    const spies = ['trace', 'log', 'info', 'warn', 'error'].map((name: any) => jest
        .spyOn(console, name)
        .mockImplementation((...args: Array<any>) => events.push([name, ...args])));

    const add = (value: any) => events.push(value);
    const log = load(path);
    try {
        callback(log, add);
    } catch (error: any) {
        add(String(error));
    }
    add([{...window.localStorage}, document.cookie]);

    spies.forEach((spy) => spy.mockRestore());
    window.localStorage.clear();
    clearCookies();

    return events;
}

const callAll = (log: any, add: (value: any) => void) => {
    add(log.getLevel());
    methods.forEach((method) => log[method](method, 1));
};

test.each<[string, (log: any, add: (value: any) => void) => void]>([
    ['use the default level', callAll],
    ['set levels', (log, add) => {
        for (const level of [0, 1, 2, 3, 4, 5, 'trace', 'WARN', 'Silent', log.levels.INFO]) {
            log.setLevel(level);
            callAll(log, add);
            add({...window.localStorage});
        }
    }],
    ['set a level without storing it', (log, add) => {
        log.setLevel('info', false);
        callAll(log, add);
    }],
    ['set the default level', (log, add) => {
        log.setDefaultLevel(log.levels.TRACE);
        callAll(log, add);
        log.setLevel('error');
        log.setDefaultLevel('debug');
        callAll(log, add);
        log.resetLevel();
        callAll(log, add);
    }],
    ['use the stored level', (log, add) => {
        window.localStorage.loglevel = 'ERROR';
        window.localStorage['loglevel:child'] = 'INFO';
        window.localStorage['loglevel:wrong'] = 'wrong';
        log.setDefaultLevel('trace');
        callAll(log, add);
        callAll(log.getLogger('child'), add);
        callAll(log.getLogger('wrong'), add);
    }],
    ['enable and disable everything', (log, add) => {
        log.enableAll();
        callAll(log, add);
        log.disableAll(false);
        callAll(log, add);
    }],
    ['refuse the level 6', (log) => log.setLevel(6)],
    ['refuse the level -1', (log) => log.setLevel(-1)],
    ['refuse unknown levels', (log) => log.setLevel('unknown')],
    ['refuse undefined', (log) => log.setDefaultLevel(undefined)],
    ['refuse loggers without a name', (log) => log.getLogger('')],
    ['refuse loggers with a number', (log) => log.getLogger(1)],
    ['create loggers', (log, add) => {
        const symbol = Symbol('symbol');
        const child = log.getLogger('child');
        const symbolChild = log.getLogger(symbol);
        add(log.getLogger('child') === child);
        add(log.getLogger(symbol) === symbolChild);
        add(Object.keys(log.getLoggers()));
        add([child.name, String(symbolChild.name), log.name]);
        log.setLevel('info');
        callAll(child, add);
        log.rebuild();
        callAll(child, add);
        child.setLevel('error');
        symbolChild.setLevel('trace');
        log.setLevel('debug');
        log.rebuild();
        callAll(child, add);
        callAll(symbolChild, add);
        child.resetLevel();
        callAll(child, add);
        child.rebuild();
        callAll(child, add);
    }],
    ['use plugins', (log, add) => {
        const {methodFactory} = log;
        log.methodFactory = (methodName, level, loggerName) => {
            const method = methodFactory(methodName, level, loggerName);
            return (message) => method([methodName, level, loggerName, message].join());
        };
        log.rebuild();
        callAll(log, add);
        callAll(log.getLogger('child'), add);
    }],
    ['use the cookie without a storage', (log, add) => {
        const localStorage = jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
            throw new Error('forbidden');
        });
        log.setLevel('info');
        add(document.cookie);
        log.setDefaultLevel('trace');
        callAll(log, add);
        log.resetLevel();
        add(document.cookie);
        document.cookie = 'loglevel%3Achild=DEBUG';
        callAll(log.getLogger('child'), add);
        localStorage.mockRestore();
    }],
])('Logger should %s like loglevel', (name, callback) => {
    expect(record('../loglevel', callback)).toEqual(record('@original/loglevel', callback));
});

test('Logger should have the same members as loglevel', () => {
    const log = load('../loglevel');
    expect(Object.keys(log).sort()).toEqual(Object.keys(load('@original/loglevel')).sort());
    expect(log.default).toBe(log);
    expect(log.noConflict()).toBe(log);
});

export {};
