import {render, screen} from '@testing-library/react';
import React from 'react';
import debounce from 'debounce';
import Items from '../Items';
import Button from '../Button';

const clickSpy = jest.fn();

jest.mock('debounce', () => jest.fn((callback) => callback));

const ResizeObserverMock = jest.fn<any, [ResizeObserverCallback]>(function(this: any) {
    this.observe = jest.fn();
    this.disconnect = jest.fn();
});
window.ResizeObserver = ResizeObserverMock;

test('Render items', () => {
    const {asFragment} = render(<Items />);

    expect(asFragment()).toMatchSnapshot();
});

test('Render items with children', () => {
    const {asFragment} = render(<Items><Button onClick={clickSpy}>Test</Button></Items>);

    expect(asFragment()).toMatchSnapshot();
});

test('Resize div should call callback', () => {
    const resizeFunction = jest.fn();
    jest.mocked(debounce).mockReturnValue(resizeFunction as unknown as ReturnType<typeof debounce>);

    render(
        <Items>
            <Button onClick={clickSpy}>Test</Button>
        </Items>
    );

    expect(ResizeObserver).toHaveBeenCalledWith(resizeFunction);
    const childRef = screen.getByRole('list');
    const parentRef = childRef.parentElement;
    expect(ResizeObserverMock.mock.instances[0].observe).toHaveBeenCalledWith(parentRef);

    if (!(parentRef instanceof HTMLElement) || !(childRef instanceof HTMLElement)) {
        throw new Error('Expected toolbar items refs');
    }

    Object.defineProperty(childRef, 'offsetWidth', {
        value: 50,
        configurable: true,
    });
    Object.defineProperty(parentRef, 'offsetWidth', {
        value: 40,
        configurable: true,
    });

    jest.mocked(debounce).mock.calls[0][0]();

    expect(screen.queryByText('Test')).not.toBeInTheDocument();
});

test('ResizeObserver.disconnect should be called before component unmount', () => {
    const {unmount} = render(
        <Items>
            <Button onClick={clickSpy}>Test</Button>
        </Items>
    );

    unmount();

    expect(ResizeObserverMock.mock.instances[0].disconnect).toHaveBeenCalled();
});

test('A subclass can override setDimensions', () => {
    const spy = jest.fn();
    class ExtendedItems extends (Items as any) {
        setDimensions = spy;
    }
    const Component = ExtendedItems as unknown as typeof Items;
    render(<Component />);

    expect(spy).toHaveBeenCalled();
});
