import {render} from '@testing-library/react';
import React from 'react';
import Menu from '../Menu';

test('The component should render a menu list', () => {
    const {container} = render(
        <Menu>
            <li>Item 1</li>
            <li>Item 2</li>
            <li>Item 3</li>
        </Menu>
    );
    expect(container).toMatchSnapshot();
});

test('Subclasses can override members', () => {
    const refSpy = jest.fn();
    class CustomMenu extends Menu {
        setRef = (ref: HTMLUListElement | null | undefined) => {
            refSpy(ref);
        };
    }

    const {container} = render(<CustomMenu />);

    expect(refSpy).toHaveBeenCalledWith(container.firstChild);
});
