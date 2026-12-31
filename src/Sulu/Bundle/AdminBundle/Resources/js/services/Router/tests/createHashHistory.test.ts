import {createHashHistory as createOriginalHashHistory, parsePath as parseOriginalPath} from 'history';
import createHashHistory, {parsePath} from '../createHashHistory';

// jsdom navigates asynchronously, and a blocked navigation is followed by a second one
const wait = () => new Promise<void>((resolve) => {
    const finish = () => {
        EventTarget.prototype.removeEventListener.call(window, 'popstate', handlePopState);
        resolve();
    };
    let timer = setTimeout(finish, 500);
    const handlePopState = () => {
        clearTimeout(timer);
        timer = setTimeout(finish, 50);
    };
    EventTarget.prototype.addEventListener.call(window, 'popstate', handlePopState);
});

beforeAll(() => {
    // the setup of the tests replaces the location by a mock, which does not know the hash
    window['_globalProxy'] = new Proxy(window, {
        get: (target, property) => property === 'location' ? document.location : Reflect.get(target, property),
    });
});

beforeEach(() => {
    window.history.replaceState(null, '', '/admin/');
});

test('Parse paths like the package history', () => {
    for (const path of ['', '/', '/a', '/a?b=c', '/a#b', '/a?b=c#d?e#f', '?a', '#a', '#a?b', '/a?b?c',
        '/a\nb?c\nd#e\nf']) {
        expect(parsePath(path)).toEqual(parseOriginalPath(path));
    }
    expect(parsePath(undefined as any)).toEqual({});
});

async function record(create: any) {
    const log: Array<any> = [];
    const removeListeners: Array<() => void> = [];
    // the listeners of the other implementation must not see the events of this one
    const addEventListener = jest.spyOn(window, 'addEventListener').mockImplementation((...args: any) => {
        EventTarget.prototype.addEventListener.apply(window, args);
        removeListeners.push(() => EventTarget.prototype.removeEventListener.apply(window, args));
    });

    window.history.pushState(null, '', '/admin/#/start?a=b#c');
    const history = create();
    const add = (name: string) => {
        const {key: stateKey, ...state} = window.history.state || {};
        const {key, ...location} = history.location;
        log.push([
            name,
            history.action,
            location,
            window.location.href,
            state,
            typeof stateKey,
            stateKey === key || key === 'default',
            /^\w{1,8}$/.test(key),
        ]);
    };

    add('start');
    const unlisten = history.listen(({action, location}) => log.push(['listen', action, location.pathname]));
    const unlistenSecond = history.listen(({action}) => log.push(['second', action]));

    history.push('/a?b=c');
    add('push text');
    history.push({pathname: '/b', search: 'x=y', hash: 'z'}, {some: 'state'});
    add('push object');
    history.push({search: '?only'});
    add('push search');
    unlistenSecond();
    history.replace({search: '', pathname: '/c'});
    add('replace');
    history.back();
    await wait();
    add('back');
    history.go(-1);
    await wait();
    add('go');
    history.forward();
    await wait();
    add('forward');
    window.location.hash = '#/manual?q=1';
    await wait();
    add('manual');
    window.location.hash = '#/manual?q=1';
    await wait();
    history.back();
    await wait();
    add('back from manual');

    const transactions: Array<any> = [];
    const unblock = history.block((transaction) => {
        const {action, location: {pathname}} = transaction;
        transactions.push(transaction);
        log.push(['block', action, pathname]);
    });
    history.push('/blocked');
    add('blocked push');
    history.back();
    await wait();
    add('blocked back');

    const event = new Event('beforeunload', {cancelable: true});
    window.dispatchEvent(event);
    log.push(event.defaultPrevented);

    unblock();
    const nextEvent = new Event('beforeunload', {cancelable: true});
    window.dispatchEvent(nextEvent);
    log.push(nextEvent.defaultPrevented);

    transactions[1].retry();
    await wait();
    add('retried back');
    transactions[0].retry();
    add('retried push');

    log.push(history.createHref('/x?y'), history.createHref({pathname: '/x', search: '?', hash: '#y'}));
    const base = document.createElement('base');
    base.setAttribute('href', '/base');
    document.head.appendChild(base);
    log.push(history.createHref('/x'));
    base.remove();

    unlisten();
    history.push('/end');
    add('end');

    removeListeners.forEach((removeListener) => removeListener());
    addEventListener.mockRestore();

    return log;
}

test('Navigate like the package history', async() => {
    const originalLog = await record(createOriginalHashHistory);
    window.history.pushState(null, '', '/admin/');
    await wait();
    const log = await record(createHashHistory);

    expect(log).toEqual(originalLog);
    expect(log.length).toBeGreaterThan(30);
});
