/**
 * The logger with the interface of the package loglevel 1. The bundles and all extensions have to use the same
 * instance, because the level and the plugins are set on it.
 */
const methodNames = ['trace', 'debug', 'info', 'warn', 'error'];
const levels: Record<string, number> = {TRACE: 0, DEBUG: 1, INFO: 2, WARN: 3, ERROR: 4, SILENT: 5};

const loggers: Record<string | symbol, any> = {};
let defaultLogger: any = null;

function createMethod(methodName: string) {
    const name = methodName === 'debug' ? 'log' : methodName;

    // binding the method instead of calling it keeps the position of the caller in the console
    return (console[name] || console.log).bind(console); // eslint-disable-line no-console
}

function tryStorage(callback: () => any) {
    try {
        return callback();
    } catch (error) {
        // the access to the storage can be forbidden
    }
}

function createLogger(name?: string | symbol, methodFactory: any = createMethod) {
    const storageKey = typeof name === 'symbol' ? '' : 'loglevel' + (name ? ':' + name : '');
    const cookieName = encodeURIComponent(storageKey) + '=';
    let inheritedLevel: number;
    let defaultLevel: number | undefined;
    let userLevel: number | undefined;

    const normalizeLevel = (level: any): number => {
        const number = typeof level === 'string' ? levels[level.toUpperCase()] : level;
        if (typeof number === 'number' && number >= 0 && number <= levels.SILENT) {
            return number;
        }

        throw new TypeError('log.setLevel() called with invalid level: ' + level);
    };

    const getStoredLevel = (): string | undefined => {
        if (!storageKey) {
            return;
        }

        const level = tryStorage(() => window.localStorage[storageKey])
            ?? tryStorage(() => document.cookie.split(cookieName)[1]?.split(';')[0]);

        return levels[level] === undefined ? undefined : level;
    };

    const storeLevel = (level: number) => {
        const levelName = (methodNames[level] || 'silent').toUpperCase();

        if (storageKey && !tryStorage(() => window.localStorage[storageKey] = levelName)) {
            tryStorage(() => document.cookie = cookieName + levelName + ';');
        }
    };

    const updateMethods = () => {
        const level = logger.getLevel();
        methodNames.forEach((methodName, index) => {
            logger[methodName] = index < level ? () => {} : logger.methodFactory(methodName, level, name);
        });
        logger.log = logger.debug;
    };

    const logger: any = {
        name,
        levels,
        methodFactory,
        getLevel: () => userLevel ?? defaultLevel ?? inheritedLevel,
        setLevel: (level: any, persist?: boolean) => {
            userLevel = normalizeLevel(level);
            if (persist !== false) {
                storeLevel(userLevel);
            }
            updateMethods();
        },
        setDefaultLevel: (level: any) => {
            defaultLevel = normalizeLevel(level);
            if (!getStoredLevel()) {
                logger.setLevel(level, false);
            }
        },
        resetLevel: () => {
            userLevel = undefined;
            if (storageKey) {
                tryStorage(() => window.localStorage.removeItem(storageKey));
                tryStorage(() => document.cookie = cookieName + '; expires=Thu, 01 Jan 1970 00:00:00 UTC');
            }
            updateMethods();
        },
        enableAll: (persist?: boolean) => logger.setLevel(levels.TRACE, persist),
        disableAll: (persist?: boolean) => logger.setLevel(levels.SILENT, persist),
        rebuild: () => {
            if (logger !== defaultLogger) {
                inheritedLevel = defaultLogger.getLevel();
            }
            updateMethods();
            if (logger === defaultLogger) {
                Object.values(loggers).forEach((childLogger) => childLogger.rebuild());
            }
        },
    };

    inheritedLevel = defaultLogger ? defaultLogger.getLevel() : levels.WARN;
    const storedLevel = getStoredLevel();
    if (storedLevel) {
        userLevel = levels[storedLevel];
    }
    updateMethods();

    return logger;
}

defaultLogger = createLogger();

Object.assign(defaultLogger, {
    default: defaultLogger,
    getLogger: (name: string | symbol) => {
        if (!name || typeof name !== 'symbol' && typeof name !== 'string') {
            throw new TypeError('You must supply a name when creating a logger.');
        }

        return loggers[name] = loggers[name] || createLogger(name, defaultLogger.methodFactory);
    },
    getLoggers: () => loggers,
    noConflict: () => defaultLogger,
});

export default defaultLogger;
