import {transformSync} from '@babel/core';
import * as mobx from 'mobx';

const source = `
    import {action, computed, observable} from 'mobx';

    export class Store {
        prefix = 'core ';
        @observable value = 1;
        @action load = (value) => {
            this.value = value;

            return this.prefix + value;
        };
        hasLoad = typeof this.load;
        @computed get double() {
            return this.value * 2;
        }
        callLoad(value) {
            return this.load(value);
        }
    }
`;

const compile = () => {
    const {code} = transformSync(source, {
        ...jest.requireActual('../../babel.config.js'),
        babelrc: false,
        configFile: false,
        filename: '/src/Store.js',
    });
    const exports = {};
    new Function('exports', 'require', code)(exports, () => mobx);

    return exports.Store;
};

test('Action fields belong to the instance and are not listed', () => {
    const Store = compile();
    const store = new Store();

    expect(mobx.isAction(store.load)).toEqual(true);
    expect(store.hasLoad).toEqual('function');
    expect(store.load(3)).toEqual('core 3');
    expect(store.double).toEqual(6);
    expect(Object.keys(store)).toEqual(['prefix', 'hasLoad', 'value']);
    expect('load' in Store.prototype).toEqual(false);
});

test.each([
    ['getter', {get: () => 'getter'}],
    ['setter', {set: () => {}}],
    ['method', {value: () => 'method', writable: true}],
])('An action field is used instead of a %s of a subclass, as in MobX 4', (name, descriptor) => {
    class Sub extends compile() {}
    Object.defineProperty(Sub.prototype, 'load', {configurable: true, ...descriptor});
    const store = new Sub();

    expect(store.callLoad(5)).toEqual('core 5');
    expect(store.value).toEqual(5);
    expect(Object.keys(store)).not.toContain('load');
});

test('A field of a subclass replaces an action field and can call it', () => {
    class Sub extends compile() {
        parentLoad = this.load;
        load = (value) => 'sub ' + this.parentLoad(value);
    }

    expect(new Sub().callLoad(2)).toEqual('sub core 2');
});

test('An observable member is used instead of a getter of a subclass after the first access', () => {
    class Sub extends compile() {
        get value() {
            return 'sub';
        }
    }
    const store = new Sub();
    expect(store.double).toEqual(2);

    expect(store.load(4)).toEqual('core 4');
    expect(store.value).toEqual(4);
});
