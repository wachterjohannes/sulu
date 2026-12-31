import React, {useRef} from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import useSortable from '../useSortable';

const HEIGHT = 50;

function SortableList({onSortEnd}: {onSortEnd: (indexes: {newIndex: number, oldIndex: number}) => void}) {
    const containerRef = useRef<HTMLDivElement>(null);
    useSortable(containerRef, {handle: '.handle', helperClass: 'dragging', item: 'section', onSortEnd});

    return (
        <div ref={containerRef}>
            {['A', 'B', 'C'].map((name) => (
                <React.Fragment key={name}>
                    <section data-testid={name}>
                        <span className="handle">{'Handle ' + name}</span>
                        {'Content ' + name}
                    </section>
                    <div>Divider</div>
                </React.Fragment>
            ))}
        </div>
    );
}

beforeEach(() => {
    jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(HEIGHT);
    jest.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function(this: HTMLElement) {
        return ['A', 'B', 'C'].indexOf(this.dataset.testid || '') * HEIGHT;
    });
});

afterEach(() => {
    jest.restoreAllMocks();
});

const drag = (element: HTMLElement, distance: number) => {
    const fire = (type: string, target: HTMLElement | Window, pageY: number) => {
        const event = new MouseEvent(type, {bubbles: true, cancelable: true});
        Object.defineProperty(event, 'pageY', {value: pageY});
        fireEvent(target, event);
    };

    fire('mousedown', element, 0);
    fire('mousemove', window, distance);

    return () => fire('mouseup', window, distance);
};

test('Move the items and show a copy while dragging', () => {
    const sortEndSpy = jest.fn();
    render(<SortableList onSortEnd={sortEndSpy} />);

    const drop = drag(screen.getByText('Handle A'), 60);

    const [item, helper] = screen.getAllByTestId('A');
    expect(item).toHaveStyle({visibility: 'hidden'});
    expect(helper).toHaveClass('dragging');
    expect(helper).toHaveStyle({transform: 'translate3d(0px,60px,0)'});
    expect(screen.getByTestId('B')).toHaveStyle({transform: 'translate3d(0px,-50px,0)'});
    expect(screen.getByTestId('C')).toHaveStyle({transform: 'translate3d(0px,0px,0)'});
    expect(sortEndSpy).not.toHaveBeenCalled();

    drop();

    expect(sortEndSpy).toHaveBeenCalledWith({newIndex: 1, oldIndex: 0});
    expect(screen.getAllByTestId('A')).toEqual([item]);
    expect(item).not.toHaveStyle({visibility: 'hidden'});
    expect(screen.getByTestId('B').style.transform).toBe('');
});

test('Move an item to the start', () => {
    const sortEndSpy = jest.fn();
    render(<SortableList onSortEnd={sortEndSpy} />);

    drag(screen.getByText('Handle C'), -200)();

    expect(sortEndSpy).toHaveBeenCalledWith({newIndex: 0, oldIndex: 2});
});

test('Only the handle starts dragging', () => {
    const sortEndSpy = jest.fn();
    render(<SortableList onSortEnd={sortEndSpy} />);

    drag(screen.getByText('Content A'), 60)();

    expect(screen.getAllByTestId('A')).toHaveLength(1);
    expect(sortEndSpy).not.toHaveBeenCalled();
});

test('Remove the copy if the list is unmounted while dragging', () => {
    const {unmount} = render(<SortableList onSortEnd={jest.fn()} />);

    drag(screen.getByText('Handle A'), 60);
    unmount();

    expect(screen.queryByTestId('A')).not.toBeInTheDocument();
});
