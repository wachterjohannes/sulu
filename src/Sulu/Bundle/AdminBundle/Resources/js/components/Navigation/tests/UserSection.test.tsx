import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import UserSection from '../UserSection';

jest.mock('../../../utils/Translator');

test('The component should render with all available props and handle clicks correctly', async() => {
    const user = userEvent.setup();
    const handleLogoutClick = jest.fn();
    const handleProfileClick = jest.fn();

    const {container} = render(
        <UserSection
            onLogoutClick={handleLogoutClick}
            onProfileClick={handleProfileClick}
            userImage="http://lorempixel.com/200/200"
            username="John Travolta"
        />
    );

    expect(container).toMatchSnapshot();

    await user.click(screen.getByRole('button', {name: /John Travolta/}));
    await user.click(screen.getByRole('button', {name: /sulu_admin.edit_profile/}));
    expect(handleProfileClick).toHaveBeenCalled();

    await user.click(screen.getByRole('button', {name: /John Travolta/}));
    await user.click(screen.getByRole('button', {name: /sulu_admin.logout/}));
    expect(handleLogoutClick).toHaveBeenCalled();
});

test('Subclasses can override members', async() => {
    const user = userEvent.setup();
    const closeSpy = jest.fn();
    class CustomUserSection extends UserSection {
        open = true;
        close = closeSpy;
    }

    render(
        <CustomUserSection
            onLogoutClick={jest.fn()}
            onProfileClick={jest.fn()}
            userImage={undefined}
            username="John Travolta"
        />
    );
    await user.click(screen.getByRole('button', {name: /sulu_admin.logout/}));

    expect(closeSpy).toHaveBeenCalledTimes(1);
});
