import React from 'react';
import {render} from '@testing-library/react';
import {autorun, computed, decorate, observable, runInAction} from 'mobx';
import {observer} from 'mobx-react';
import {extendable} from '../extendable';

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- used as type
declare class CoreClass extends React.Component {
    get x(): string;
}

const createCore = () => {
    const Core = extendable(function Core(props: {}, self: any) {
        return <p>{self.prefix}{self.x}</p>;
    }, {
        methods: {
            get x() {
                return 'base';
            },
        },
        setup(self: any) {
            self.prefix = '-';
        },
    });
    decorate(Core as any, {prefix: observable, x: computed});

    return Core as unknown as typeof CoreClass;
};

test('An undecorated getter of a subclass overrides a computed member of an extendable component', () => {
    const Core = createCore();
    class Sub extends Core {
        get x() {
            return 'sub+' + super.x;
        }
    }
    class SubSub extends Sub {
        get x() {
            return 'subsub+' + super.x;
        }
    }

    expect(render(<Core />).container).toHaveTextContent(/^-base$/);
    expect(render(<Sub />).container).toHaveTextContent(/^-sub\+base$/);
    expect(render(<SubSub />).container).toHaveTextContent(/^-subsub\+sub\+base$/);
});

test('A decorated getter of a subclass overrides a computed member of an extendable component', () => {
    const Core = createCore();
    class Sub extends Core {
        @computed get x() {
            return 'sub+' + super.x;
        }
    }

    expect(render(<Sub />).container).toHaveTextContent(/^-sub\+base$/);
});

test('An undecorated getter of a subclass overrides a computed member of an observer class', () => {
    @observer
    class Base extends React.Component {
        @observable prefix = '-';

        @computed get x() {
            return 'base';
        }

        render() {
            return <p>{this.prefix}{this.x}</p>;
        }
    }
    class Sub extends Base {
        get x() {
            return 'sub+' + super.x;
        }
    }

    expect(render(<Sub />).container).toHaveTextContent(/^-sub\+base$/);
});

test('An undecorated getter of a store subclass stays reactive and does not affect its parent', () => {
    class Store {
        @observable value = 1;

        @computed get double() {
            return this.value * 2;
        }
    }
    class Sub extends Store {
        get double() {
            return super.double + 1;
        }
    }

    const store = new Store();
    const sub = new Sub();
    const seen: Array<number> = [];
    autorun(() => {
        seen.push(sub.double);
    });
    runInAction(() => {
        sub.value = 2;
    });

    expect(seen).toEqual([3, 5]);
    expect(store.double).toEqual(2);
});
