import React from 'react';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RoleAssignment from '../RoleAssignment';
import type {Localization} from 'sulu-admin-bundle/stores';
import type {ComponentType} from 'react';

jest.mock('sulu-admin-bundle/utils/Translator');

function getDisplayButton(container: HTMLElement): HTMLElement {
    const displayButton = container.querySelector('button.displayValue');

    if (!(displayButton instanceof HTMLElement)) {
        throw new Error('Expected display value button');
    }

    return displayButton;
}

function renderRoleAssignment(props: Record<string, any> = {}, Component: ComponentType<any> = RoleAssignment) {
    const body = document.body;
    const table = document.createElement('table');
    const tbody = document.createElement('tbody');

    if (!body) {
        throw new Error('Expected document body');
    }

    table.appendChild(tbody);
    body.appendChild(table);

    return render(<Component {...props} />, {container: tbody});
}

test('Render component', () => {
    const value = {
        id: 1,
        role: {
            id: 5,
            name: 'Role Name 5',
            system: 'Sulu',
        },
        locales: ['de'],
    };

    const localizations: Array<Localization & {localization: string}> = [
        {
            country: '',
            default: '1',
            language: 'en',
            locale: 'en',
            localization: 'en',
            shadow: '',
        },
        {
            country: '',
            default: '0',
            language: 'de',
            locale: 'de',
            localization: 'de',
            shadow: '',
        },
    ];

    const {container} = renderRoleAssignment({
        localizations,
        onChange: jest.fn(),
        value,
    });

    expect(container).toMatchSnapshot();
});

test('Render component in disabled state', () => {
    const value = {
        id: 1,
        role: {
            id: 5,
            name: 'Role Name 5',
            system: 'Sulu',
        },
        locales: ['de'],
    };

    const localizations: Array<Localization & {localization: string}> = [
        {
            country: '',
            default: '1',
            language: 'en',
            locale: 'en',
            localization: 'en',
            shadow: '',
        },
        {
            country: '',
            default: '0',
            language: 'de',
            locale: 'de',
            localization: 'de',
            shadow: '',
        },
    ];

    const {container} = renderRoleAssignment({
        disabled: true,
        localizations,
        onChange: jest.fn(),
        value,
    });

    expect(container).toMatchSnapshot();
});

test('The component should trigger the change callback', async() => {
    const user = userEvent.setup();
    const value = {
        id: 1,
        role: {
            id: 5,
            name: 'Role Name 5',
            system: 'Sulu',
        },
        locales: ['de'],
    };

    const localizations: Array<Localization & {localization: string}> = [
        {
            country: '',
            default: '1',
            language: 'en',
            locale: 'en',
            localization: 'en',
            shadow: '',
        },
        {
            country: '',
            default: '0',
            language: 'de',
            locale: 'de',
            localization: 'de',
            shadow: '',
        },
    ];

    const onChangeSpy = jest.fn();
    const {container} = renderRoleAssignment({
        localizations,
        onChange: onChangeSpy,
        value,
    });

    await user.click(getDisplayButton(container));
    await user.click(screen.getByRole('button', {name: /en$/}));

    const expectedValue = {
        id: 1,
        role: {
            id: 5,
            name: 'Role Name 5',
            system: 'Sulu',
        },
        locales: ['de', 'en'],
    };
    expect(onChangeSpy).toHaveBeenCalledWith(expectedValue);
});

test('Call handleChange of a subclass', async() => {
    const overrideSpy = jest.fn();
    class CustomRoleAssignment extends RoleAssignment {
        handleChange = overrideSpy;
    }

    const user = userEvent.setup();
    renderRoleAssignment({
        localizations: [{locale: 'en'}, {locale: 'de'}],
        onChange: jest.fn(),
        value: {id: 1, locales: [], role: {id: 5, name: 'Role Name 5', system: 'Sulu'}},
    }, CustomRoleAssignment);
    await user.click(getDisplayButton(document.body));
    await user.click(screen.getByRole('button', {name: 'en'}));

    expect(overrideSpy).toHaveBeenCalled();
});
