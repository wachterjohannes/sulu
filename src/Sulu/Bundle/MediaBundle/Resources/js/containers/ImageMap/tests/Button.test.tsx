import React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Button from '../Button';

test('Should render with icon and disabled', () => {
    const {container} = render(<Button disabled={true} icon="su-plus-circle" onClick={jest.fn()} />);

    expect(container).toMatchSnapshot();
});

test('Should call the callback on click', () => {
    const onClick = jest.fn();
    render(<Button icon="su-plus-circle" onClick={onClick} />);

    const clickEvent = new MouseEvent('click', {bubbles: true, cancelable: true});
    const preventDefaultSpy = jest.spyOn(clickEvent, 'preventDefault');

    fireEvent(screen.getByRole('button'), clickEvent);

    expect(preventDefaultSpy).toHaveBeenCalled();
    expect(onClick).toHaveBeenCalled();
});

test('Should call a member overridden by a subclass of Button', async() => {
    const user = userEvent.setup();
    const spy = jest.fn();
    class CustomButton extends Button {
        handleClick = spy;
    }

    render(<CustomButton icon="su-plus" onClick={jest.fn()} />);
    await user.click(screen.getByRole('button'));

    expect(spy).toHaveBeenCalledTimes(1);
});
