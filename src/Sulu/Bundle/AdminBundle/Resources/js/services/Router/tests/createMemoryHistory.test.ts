import {createMemoryHistory as createOriginalMemoryHistory} from 'history';
import createMemoryHistory from '../createMemoryHistory';

function record(create: any) {
    const log: Array<any> = [];
    const withoutKey = ({key, ...location}: any) => ({...location, hasKey: /^\w{1,8}$/.test(key)});
    const add = (history: any, name: string) => {
        log.push([name, history.index, history.action, withoutKey(history.location)]);
    };

    const history = create();
    add(history, 'initial');

    const unlisten = history.listen(({action, location}: any) => log.push(['listen', action, withoutKey(location)]));

    history.push('/a?b=c#d');
    add(history, 'push string');
    history.push({search: '?only=search'}, {some: 'state'});
    add(history, 'push object');
    history.replace({pathname: '/b'}, 'state');
    add(history, 'replace');
    history.push({pathname: '/ignored-state', state: 'ignored'});
    add(history, 'push object with state');
    history.back();
    add(history, 'back');
    history.go(-10);
    add(history, 'go before the first entry');
    history.forward();
    add(history, 'forward');
    history.push('/c');
    add(history, 'push removes the following entries');
    history.forward();
    add(history, 'forward at the end');

    let blocked: any;
    const unblock = history.block((transaction: any) => {
        blocked = transaction;
        log.push(['block', transaction.action, withoutKey(transaction.location)]);
    });
    const actions: Array<() => void> = [
        () => history.push('/d'),
        () => history.replace('/e'),
        () => history.back(),
    ];
    actions.forEach((action) => {
        action();
        add(history, 'blocked');
    });
    unblock();
    blocked.retry();
    add(history, 'retry');

    unlisten();
    history.push('/f');
    add(history, 'push without listener');

    log.push(history.createHref('/a?b'), history.createHref({pathname: '/a', search: 'b', hash: '#c'}));

    add(create({initialEntries: ['/a', {pathname: '/b', state: 'state'}, '/c']}), 'last initial entry');
    add(create({initialEntries: ['/a', {pathname: '/b', state: 'state'}, '/c'], initialIndex: 1}), 'initial index');
    add(create({initialEntries: ['/a', '/b'], initialIndex: 7}), 'initial index out of bounds');

    return log;
}

test('Behave like the memory history of the package history', () => {
    const log = record(createMemoryHistory);

    expect(log.length).toBeGreaterThan(30);
    expect(log).toEqual(record(createOriginalMemoryHistory));
});
