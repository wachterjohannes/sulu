import React from 'react';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ToolbarSnackbars from '../ToolbarSnackbars';
import ToolbarStore from '../stores/ToolbarStore';

jest.mock('../../../utils/Translator');

test('Should call "handleErrorSnackbarCloseClick" overridden by a subclass', async() => {
    const spy = jest.fn();
    class ExtendedToolbarSnackbars extends ToolbarSnackbars {
        handleErrorSnackbarCloseClick = spy;
    }

    const toolbarStore = new ToolbarStore();
    toolbarStore.setConfig({errors: ['Something went wrong']});

    render(<ExtendedToolbarSnackbars toolbarStore={toolbarStore} />);
    await userEvent.click(screen.getByRole('button', {name: 'su-times'}));

    expect(spy).toHaveBeenCalled();
    expect(toolbarStore.errors).toHaveLength(1);
});
