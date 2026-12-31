import {autorun, isObservableProp, observable, set, toJS} from 'mobx';

test('Make a key observable that was assigned to an observable object before', () => {
    const data: Record<string, any> = observable({});
    const seen: Array<any> = [];
    autorun(() => seen.push(toJS(data)));

    data.locale = 'en';
    set(data, data);

    expect(isObservableProp(data, 'locale')).toEqual(true);
    expect(seen).toEqual([{}, {locale: 'en'}]);

    set(data, 'locale', 'de');
    expect(seen[seen.length - 1]).toEqual({locale: 'de'});
});
