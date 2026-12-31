import {autorun, computed, observable} from 'mobx';
import * as lib from 'mobx/lib/mobx';
import {observer} from 'mobx-react';
import React from 'react';
import * as reactDOM from 'react-dom';
import {extendable} from '../extendable';
import FormInspector from '../../containers/Form/FormInspector';
import MemoryFormStore from '../../containers/Form/stores/MemoryFormStore';

// removed from the types of React 19
const {findDOMNode, render, unmountComponentAtNode} = reactDOM as any;

// Extensions of existing projects read these fields, because MobX 4 did not hide them.

test('Read the value of boxes and computed values without get()', () => {
    const {locale}: any = {locale: observable.box('en')};
    const upper: any = computed(() => locale.get().toUpperCase());
    expect(locale.value).toEqual('en');
    expect(upper.value).toEqual(expect.objectContaining({cause: null}));
    expect(upper.get()).toEqual('EN');
    expect(upper.value).toEqual('EN');

    const listener = jest.fn();
    const dispose = autorun(() => listener(locale.value));
    locale.set('de');
    expect(locale.value).toEqual('de');
    expect(listener).toHaveBeenCalledTimes(1);
    dispose();

    expect((lib.observable.box(1) as any).value).toEqual(1);
});

test('Read the locale of a form store like existing projects do', () => {
    const locale: any = observable.box('en');
    const formStore = new MemoryFormStore({}, {}, undefined, locale);
    const inspector: any = new FormInspector(formStore as any);

    expect(inspector.formStore.locale.value).toEqual('en');
    locale.set('de');
    expect(inspector.formStore.locale.value).toEqual('de');
});

test('Read "$mobx" of objects, arrays and maps', () => {
    const object: any = observable({
        a: 1,
        get double() {
            return this.a * 2;
        },
    });
    expect(object.$mobx.values.a.value).toEqual(1);
    expect(object.$mobx.values.double.get()).toEqual(2);
    expect(Object.keys(object.$mobx.values)).toEqual(['a', 'double']);
    expect((observable([1, 2]) as any).$mobx.values).toEqual([1, 2]);
    expect((observable.map({a: 1}) as any)._data.get('a').value).toEqual(1);

    class Store {
        @observable title = 'x';
    }
    const store: any = new Store();
    store.title = 'y';
    expect(store.$mobx.values.title.value).toEqual('y');
});

test('Do not list "$mobx" as key', () => {
    const object: any = observable({a: 1, list: [1]});
    const keys: Array<string> = [];
    for (const key in object) {
        keys.push(key);
    }
    const listKeys: Array<string> = [];
    for (const key in object.list) {
        listKeys.push(key);
    }

    expect(keys).toEqual(['a', 'list']);
    expect(listKeys).toEqual([]);
    expect(Object.keys(object)).toEqual(['a', 'list']);
    expect(JSON.stringify(object)).toEqual('{"a":1,"list":[1]}');
    expect({...object}.$mobx).toBeUndefined();
});

test('Read the reaction and the DOM node of components', () => {
    const container = document.createElement('div');
    const refs: any = {};
    const setRef = (name: string) => (ref: any) => {
        refs[name] = ref || refs[name];
    };
    const Core: any = extendable(function Core() {
        return <b />;
    });
    @observer
    class Parent extends React.Component<{ref?: any}> {
        render() {
            return <p><Core ref={setRef('core')} /></p>;
        }
    }
    render(<Parent ref={setRef('observer')} />, container);

    const {$mobx} = refs.observer.render;
    expect($mobx.isDisposed).toEqual(false);
    // eslint-disable-next-line react/no-find-dom-node -- extensions call it
    expect(findDOMNode(refs.observer)).toBe(container.querySelector('p'));
    // eslint-disable-next-line react/no-find-dom-node -- extensions call it
    expect(findDOMNode(refs.core)).toBe(container.querySelector('b'));
    unmountComponentAtNode(container);
    expect($mobx.isDisposed).toEqual(true);
});
