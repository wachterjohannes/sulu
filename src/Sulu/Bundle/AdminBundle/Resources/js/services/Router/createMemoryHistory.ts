import {createEvents, createPath, parsePath} from './createHashHistory';
import type {Location, Path, Update} from './createHashHistory';

/**
 * Keeps the current location in memory, for routers which leave the URL of the browser alone. The behavior and the
 * interface are the ones of "createMemoryHistory" of the package history 5.
 */
export default function createMemoryHistory(
    {initialEntries = ['/'], initialIndex}: {initialEntries?: Array<Path | string>, initialIndex?: number} = {}
) {
    const listeners = createEvents<Update>();
    const blockers = createEvents<Update & {retry: () => void}>();

    const createLocation = (to: Path | string, pathname: string, state: any): Location => ({
        pathname,
        search: '',
        hash: '',
        state,
        ...(typeof to === 'string' ? parsePath(to) : to),
        key: Math.random().toString(36).slice(2, 10),
    });

    const entries = initialEntries.map((entry) => createLocation(entry, '/', null));
    const clamp = (index: number) => Math.min(Math.max(index, 0), entries.length - 1);

    let action = 'POP';
    let index = clamp(initialIndex ?? entries.length - 1);
    let location = entries[index];

    const navigate = (nextAction: string, nextLocation: Location, apply: () => void, retry: () => void) => {
        if (!blockers.isEmpty()) {
            blockers.call({action: nextAction, location: nextLocation, retry});

            return;
        }

        apply();
        action = nextAction;
        location = nextLocation;
        listeners.call({action, location});
    };

    const push = (to: Path | string, state: any = null) => {
        const nextLocation = {...createLocation(to, location.pathname, state), state};
        navigate('PUSH', nextLocation, () => {
            index += 1;
            entries.splice(index, entries.length, nextLocation);
        }, () => push(to, state));
    };

    const replace = (to: Path | string, state: any = null) => {
        const nextLocation = {...createLocation(to, location.pathname, state), state};
        navigate('REPLACE', nextLocation, () => {
            entries[index] = nextLocation;
        }, () => replace(to, state));
    };

    const go = (delta: number) => {
        const nextIndex = clamp(index + delta);
        navigate('POP', entries[nextIndex], () => {
            index = nextIndex;
        }, () => go(delta));
    };

    return {
        get index() {
            return index;
        },
        get action() {
            return action;
        },
        get location() {
            return location;
        },
        createHref: (to: Path | string) => typeof to === 'string' ? to : createPath(to),
        push,
        replace,
        go,
        back: () => go(-1),
        forward: () => go(1),
        listen: listeners.add,
        block: blockers.add,
    };
}
