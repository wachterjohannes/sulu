import React from 'react';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import listAdapterDefaultProps from '../../../../utils/TestHelper/listAdapterDefaultProps';
import IconAdapter from '../../adapters/IconAdapter';

test('Should call onItemSelectionChange when an icon is clicked', async() => {
    const user = userEvent.setup();
    const itemSelectionChangeSpy = jest.fn();

    render(
        <IconAdapter
            {...listAdapterDefaultProps}
            data={[{id: 'icon-1', content: 'Icon 1'}, {id: 'icon-2', content: 'Icon 2'}]}
            onItemSelectionChange={itemSelectionChangeSpy}
            selections={['icon-2']}
        />
    );

    await user.click(screen.getByText('icon-1'));
    expect(itemSelectionChangeSpy).toHaveBeenLastCalledWith('icon-1', true);

    await user.click(screen.getByText('icon-2'));
    expect(itemSelectionChangeSpy).toHaveBeenLastCalledWith('icon-2', false);
});

test('Should call the overridden renderIcon of a subclass', () => {
    class ExtendedIconAdapter extends IconAdapter {
        renderIcon(icon: {content: string, id: string}) {
            return <div key={icon.id}>{'overridden ' + icon.id}</div>;
        }
    }

    render(<ExtendedIconAdapter {...listAdapterDefaultProps} data={[{id: 'icon-1', content: 'Icon 1'}]} />);

    expect(screen.getByText('overridden icon-1')).toBeInTheDocument();
});
