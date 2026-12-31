import React from 'react';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ColumnOption from '../ColumnOption';

test('Should toggle the visibility when the icon is clicked', async() => {
    const user = userEvent.setup();
    const changeSpy = jest.fn();

    render(<ColumnOption label="Title" onChange={changeSpy} schemaKey="title" visibility="yes" />);

    await user.click(screen.getByLabelText('su-eye'));
    expect(changeSpy).toHaveBeenCalledWith('no', 'title');
});

test('Should call the overridden handleIconClick of a subclass', async() => {
    const user = userEvent.setup();
    const changeSpy = jest.fn();
    const overrideSpy = jest.fn();

    class ExtendedColumnOption extends ColumnOption {
        handleIconClick = overrideSpy;
    }

    render(<ExtendedColumnOption label="Title" onChange={changeSpy} schemaKey="title" visibility="yes" />);

    await user.click(screen.getByLabelText('su-eye'));
    expect(overrideSpy).toHaveBeenCalled();
    expect(changeSpy).not.toHaveBeenCalled();
});
