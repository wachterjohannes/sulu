/**
 * Keeps the current location in the hash of the URL. The behavior, the state in "window.history" and the interface are
 * the ones of "createHashHistory" of the package history 5, because extensions can reach it by "router.history".
 */
export type Path = {hash?: string, pathname?: string, search?: string};
export type Location = {hash: string, key: string, pathname: string, search: string, state: any};
export type Update = {action: string, location: Location};

export function createEvents<T>() {
    let callbacks: Array<(argument: T) => void> = [];

    return {
        isEmpty: () => !callbacks.length,
        call: (argument: T) => callbacks.forEach((callback) => callback && callback(argument)),
        add: (callback: (argument: T) => void) => {
            callbacks.push(callback);

            return () => {
                callbacks = callbacks.filter((otherCallback) => otherCallback !== callback);
            };
        },
    };
}

function preventUnload(event: BeforeUnloadEvent) {
    event.preventDefault();
    event.returnValue = '';
}

export function parsePath(path: string): Path {
    const [, pathname, search, hash] = /^([^?#]*)(\?[^#]*)?(#[^]*)?$/.exec(path || '') as RegExpExecArray;

    return {
        ...(hash && {hash}),
        ...(search && {search}),
        ...(pathname && {pathname}),
    };
}

export function createPath({hash = '', pathname = '/', search = ''}: Path) {
    const addPart = (part: string, delimiter: string) => part && part !== delimiter
        ? (part.startsWith(delimiter) ? part : delimiter + part)
        : '';

    return pathname + addPart(search, '?') + addPart(hash, '#');
}

export default function createHashHistory() {
    const {history: globalHistory} = window;
    const listeners = createEvents<Update>();
    const blockers = createEvents<Update & {retry: () => void}>();
    let action = 'POP';
    let blockedPop: Update & {retry: () => void} | null = null;

    const readLocation = (): [number | undefined, Location] => {
        const state = globalHistory.state || {};

        return [state.idx, {
            pathname: '/',
            search: '',
            hash: '',
            ...parsePath(window.location.hash.slice(1)),
            state: state.usr || null,
            key: state.key || 'default',
        }];
    };

    let [index, location] = readLocation();

    const update = (nextAction: string) => {
        action = nextAction;
        [index, location] = readLocation();
        listeners.call({action, location});
    };

    const go = (delta?: number) => globalHistory.go(delta);

    const handlePop = () => {
        if (blockedPop) {
            blockers.call(blockedPop);
            blockedPop = null;

            return;
        }

        if (blockers.isEmpty()) {
            update('POP');

            return;
        }

        const [nextIndex, nextLocation] = readLocation();
        const delta = nextIndex === undefined || nextIndex === null ? 0 : index as number - nextIndex;
        if (delta) {
            // goes back to the current location, the blockers are called afterwards
            blockedPop = {action: 'POP', location: nextLocation, retry: () => go(-delta)};
            go(delta);
        }
    };

    window.addEventListener('popstate', handlePop);
    window.addEventListener('hashchange', () => {
        if (createPath(readLocation()[1]) !== createPath(location)) {
            handlePop();
        }
    });

    if (index === undefined || index === null) {
        index = 0;
        globalHistory.replaceState({...globalHistory.state, idx: index}, '');
    }

    const createHref = (to: Path | string) => {
        const base = document.querySelector('base');

        return (base && base.getAttribute('href') ? window.location.href.split('#')[0] : '')
            + '#' + (typeof to === 'string' ? to : createPath(to));
    };

    const navigate = (nextAction: 'PUSH' | 'REPLACE', to: Path | string, state: any = null) => {
        const nextLocation = {
            pathname: location.pathname,
            hash: '',
            search: '',
            ...(typeof to === 'string' ? parsePath(to) : to),
            state,
            key: Math.random().toString(36).slice(2, 10),
        };

        if (!blockers.isEmpty()) {
            blockers.call({
                action: nextAction,
                location: nextLocation,
                retry: () => navigate(nextAction, to, state),
            });

            return;
        }

        const isPush = nextAction === 'PUSH';
        const url = createHref(nextLocation);
        const historyState = {usr: state, key: nextLocation.key, idx: index as number + (isPush ? 1 : 0)};

        if (isPush) {
            try {
                globalHistory.pushState(historyState, '', url);
            } catch (error) {
                // the number of entries is limited in Safari
                window.location.assign(url);
            }
        } else {
            globalHistory.replaceState(historyState, '', url);
        }

        update(nextAction);
    };

    return {
        get action() {
            return action;
        },
        get location() {
            return location;
        },
        createHref,
        push: (to: Path | string, state?: any) => navigate('PUSH', to, state),
        replace: (to: Path | string, state?: any) => navigate('REPLACE', to, state),
        go,
        back: () => go(-1),
        forward: () => go(1),
        listen: listeners.add,
        block: (blocker: (transaction: Update & {retry: () => void}) => void) => {
            const unblock = blockers.add(blocker);
            window.addEventListener('beforeunload', preventUnload);

            return () => {
                unblock();
                if (blockers.isEmpty()) {
                    window.removeEventListener('beforeunload', preventUnload);
                }
            };
        },
    };
}
