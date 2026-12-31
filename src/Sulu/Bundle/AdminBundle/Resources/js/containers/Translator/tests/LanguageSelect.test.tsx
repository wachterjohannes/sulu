import React from 'react';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LanguageSelect from '../LanguageSelect';

const props = {
    ariaLabel: 'Target language',
    languages: [
        {label: 'English (British)', locale: 'EN-GB'},
        {label: 'French', locale: 'FR'},
        {label: 'German', locale: 'DE'},
    ],
    messages: {
        allLanguages: 'All languages',
        searchLanguages: 'Search languages',
        suggestedLanguages: 'Suggested languages',
    },
    onChange: jest.fn(),
    suggestedLocales: ['en'],
    value: 'fr',
};

test('Should offer the suggested languages first and filter by the search term', async() => {
    render(<LanguageSelect {...props} />);
    await userEvent.click(screen.getByRole('button', {name: 'Target language'}));

    expect(screen.getAllByRole('button').map((button) => button.dataset.locale).filter(Boolean))
        .toEqual(['EN-GB', 'FR', 'DE']);

    await userEvent.type(screen.getByRole('textbox'), 'ger');

    expect(screen.getAllByRole('button').map((button) => button.dataset.locale).filter(Boolean)).toEqual(['DE']);
    expect(screen.queryByText('Suggested languages')).not.toBeInTheDocument();
});

test('Should call "handleLanguageClick" overridden by a subclass', async() => {
    const spy = jest.fn();
    class ExtendedLanguageSelect extends LanguageSelect {
        handleLanguageClick = spy;
    }

    render(<ExtendedLanguageSelect {...props} />);
    await userEvent.click(screen.getByRole('button', {name: 'Target language'}));
    await userEvent.click(screen.getByText('German'));

    expect(spy).toHaveBeenCalled();
    expect(props.onChange).not.toHaveBeenCalled();
});
