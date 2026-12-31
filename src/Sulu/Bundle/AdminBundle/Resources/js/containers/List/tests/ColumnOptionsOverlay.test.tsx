import React from 'react';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ColumnOptionsOverlay from '../ColumnOptionsOverlay';
import type {Schema} from '../types';

jest.mock('../../../utils/Translator');

const SCHEMA: Schema = {
    title: {
        filterType: null,
        filterTypeParameters: null,
        label: 'Title',
        sortable: true,
        transformerTypeParameters: {},
        type: 'string',
        visibility: 'yes',
    },
};

test('Should confirm with the changed schema', async() => {
    const user = userEvent.setup();
    const confirmSpy = jest.fn();

    render(<ColumnOptionsOverlay onClose={jest.fn()} onConfirm={confirmSpy} open={true} schema={SCHEMA} />);

    await user.click(screen.getByLabelText('su-eye'));
    await user.click(screen.getByRole('button', {name: 'sulu_admin.confirm'}));

    expect(confirmSpy).toHaveBeenCalledWith({title: {...SCHEMA.title, visibility: 'no'}});
});

test('Should call the overridden handleConfirm of a subclass', async() => {
    const user = userEvent.setup();
    const confirmSpy = jest.fn();
    const overrideSpy = jest.fn();

    class ExtendedColumnOptionsOverlay extends ColumnOptionsOverlay {
        handleConfirm = overrideSpy;
    }

    render(<ExtendedColumnOptionsOverlay onClose={jest.fn()} onConfirm={confirmSpy} open={true} schema={SCHEMA} />);

    await user.click(screen.getByRole('button', {name: 'sulu_admin.confirm'}));

    expect(overrideSpy).toHaveBeenCalled();
    expect(confirmSpy).not.toHaveBeenCalled();
});
