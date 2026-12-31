import React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ColumnOptionsOverlay from '../ColumnOptionsOverlay';
import type {Schema} from '../types';

jest.mock('../../../utils/Translator');

const drag = (handle: HTMLElement, distance: number) => {
    const fire = (type: string, target: HTMLElement | Window, pageY: number) => {
        const event = new MouseEvent(type, {bubbles: true, cancelable: true});
        Object.defineProperty(event, 'pageY', {value: pageY});
        fireEvent(target, event);
    };

    fire('mousedown', handle, 0);
    fire('mousemove', window, distance);
    fire('mouseup', window, distance);
};

const mockPositions = (height: number) => {
    jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(height);
    jest.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function(this: HTMLElement) {
        return Array.from(this.parentElement?.children || []).indexOf(this) * height;
    });
};

afterEach(() => {
    jest.restoreAllMocks();
});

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

test('Should keep the position of hidden entries when an entry is dragged', async() => {
    mockPositions(50);
    // jsdom has no layout, without a height the dragged entry would be locked to its position
    jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function(this: HTMLElement) {
        return new DOMRect(0, this.offsetTop, 100, 200);
    });
    const user = userEvent.setup();
    const confirmSpy = jest.fn();
    const schema: Schema = {
        id: {...SCHEMA.title, label: 'Id', visibility: 'never'},
        title: SCHEMA.title,
        secret: {...SCHEMA.title, label: 'Secret', visibility: 'never'},
        name: {...SCHEMA.title, label: 'Name'},
        date: {...SCHEMA.title, label: 'Date'},
    };

    render(<ColumnOptionsOverlay onClose={jest.fn()} onConfirm={confirmSpy} open={true} schema={schema} />);
    expect(screen.queryByText('Secret')).not.toBeInTheDocument();

    drag(screen.getAllByLabelText('su-more')[0], 60);
    await user.click(screen.getByRole('button', {name: 'sulu_admin.confirm'}));

    expect(Object.keys(confirmSpy.mock.calls[0][0])).toEqual(['id', 'secret', 'name', 'title', 'date']);
});
