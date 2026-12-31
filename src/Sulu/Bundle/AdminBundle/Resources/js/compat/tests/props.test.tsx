import React from 'react';
import {act, render} from '@testing-library/react';
import {autorun, computed, decorate, observable} from 'mobx';
import {observer} from 'mobx-react';
import {extendable} from '../extendable';
import ArrowMenu from '../../components/ArrowMenu';

let consoleError: jest.SpyInstance;

beforeEach(() => {
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
});

type ChildProps = {children: () => any, counter?: number};
type ParentProps = {counter?: number, title: string};

const createComponents = () => {
    const renderTitle = jest.fn();
    const Child = extendable(function Child({children}: ChildProps) {
        return <p>{children()}</p>;
    });
    const Parent = extendable(function Parent({counter}: ParentProps, self: any) {
        return <Child counter={counter}>{self.renderTitle}</Child>;
    }, {
        methods: {
            get upperTitle(): string {
                return (this as any).props.title.toUpperCase();
            },
        },
        setup(self: any) {
            self.renderTitle = () => {
                renderTitle(self.props.title);

                return self.props.title + self.upperTitle;
            };
        },
    });
    decorate(Parent, {upperTitle: computed});

    return {Parent, renderTitle};
};

test('A child calling a function that never changes should render once with the new props of its parent', () => {
    const {Parent, renderTitle} = createComponents();
    const {container, rerender} = render(<Parent title="a" />);
    expect(container).toHaveTextContent('aA');

    rerender(<Parent title="b" />);
    expect(container).toHaveTextContent('bB');
    expect(renderTitle.mock.calls).toEqual([['a'], ['b']]);
});

test('A child that is rendered by React anyway should not be rendered again', () => {
    const {Parent, renderTitle} = createComponents();
    const {container, rerender} = render(<Parent counter={1} title="a" />);

    rerender(<Parent counter={2} title="b" />);
    expect(container).toHaveTextContent('bB');
    expect(renderTitle.mock.calls).toEqual([['a'], ['b']]);
});

test('Computed values and autoruns should see new props before the component is updated', () => {
    const calls: Array<any> = [];
    const {Parent} = createComponents();
    class Sub extends (Parent as any as typeof React.Component<ParentProps>) {
        disposer = autorun(() => calls.push(['autorun', this.props.title, (this as any).upperTitle]));

        componentDidUpdate(prevProps: ParentProps) {
            calls.push(['didUpdate', prevProps.title, (this as any).upperTitle]);
        }

        componentWillUnmount() {
            this.disposer();
        }
    }

    const {rerender, unmount} = render(<Sub title="a" />);
    rerender(<Sub title="b" />);
    unmount();

    expect(calls).toEqual([['autorun', 'a', 'A'], ['autorun', 'b', 'B'], ['didUpdate', 'a', 'B']]);
});

test('Observer classes and functions reading the props of another component should follow them', () => {
    const parent = React.createRef<any>();
    const store = observable({visible: false});
    const Other = observer(function Other() {
        return <i>{store.visible && parent.current.props.title}</i>;
    });
    @observer
    class OtherClass extends React.Component {
        render() {
            return <b>{store.visible && parent.current.props.title}</b>;
        }
    }
    const Parent: any = createComponents().Parent;
    const App = ({title}: {title: string}) => (
        <>
            <Other />
            <Parent ref={parent} title={title} />
            <OtherClass />
        </>
    );

    const {container, rerender} = render(<App title="a" />);
    act(() => {
        store.visible = true;
    });
    expect(container.innerHTML).toEqual('<i>a</i><p>aA</p><b>a</b>');

    rerender(<App title="b" />);
    expect(container.innerHTML).toEqual('<i>b</i><p>bB</p><b>b</b>');
});

test('An open ArrowMenu should show changed children without a warning of React', () => {
    const renderMenu = (label: string) => (
        <ArrowMenu anchorElement={<button type="button">Open</button>} open={true}>
            <ArrowMenu.Section title="Section">
                <ArrowMenu.Action onClick={jest.fn()}>{label}</ArrowMenu.Action>
            </ArrowMenu.Section>
        </ArrowMenu>
    );

    const {rerender} = render(renderMenu('First'));
    expect(document.body).toHaveTextContent(/First/);

    rerender(renderMenu('Second'));
    expect(document.body).toHaveTextContent(/Second/);
    expect(document.body).not.toHaveTextContent(/First/);
});
