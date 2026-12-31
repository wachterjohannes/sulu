import {render} from '@testing-library/react';
import React from 'react';
import Masonry from '../Masonry';

test('Render an empty Masonry container', () => {
    const {container} = render(<Masonry />);
    expect(container).toMatchSnapshot();
});

test('Render a Masonry container with items', () => {
    const {container} = render(
        <Masonry>
            <div>
                <img src="http://lorempixel.com/300/200" />
            </div>
            <div>
                <img src="http://lorempixel.com/300/200" />
            </div>
            <div>
                <img src="http://lorempixel.com/300/200" />
            </div>
        </Masonry>
    );
    expect(container).toMatchSnapshot();
});

test('Subclasses can override members', () => {
    const updateSpy = jest.fn();
    class CustomMasonry extends Masonry {
        handleChildrenUpdates = updateSpy;
    }

    const {rerender} = render(<CustomMasonry><div key="1" /></CustomMasonry>);
    expect(updateSpy).not.toHaveBeenCalled();

    rerender(<CustomMasonry><div key="1" /><div key="2" /></CustomMasonry>);
    expect(updateSpy).toHaveBeenCalledTimes(1);
});
