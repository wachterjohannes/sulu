import React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import Messages from '../Messages';

jest.mock('../../../containers', () => ({
    TextEditor: () => null,
}));

const selectedText = {
    collapsed: true,
    displayActions: false,
    text: 'Selected text',
    title: 'Selected',
    type: 'text_line' as const,
};

const props = {
    error: undefined,
    isLoading: false,
    loader: undefined,
    locale: 'en',
    messages: [selectedText],
    onCopy: jest.fn(),
    onErrorActionClick: jest.fn(),
    onInsert: jest.fn(),
    onMessageClicked: jest.fn(),
    onRetry: jest.fn(),
};

test('Should mark the selected text as scrolled', () => {
    const {container} = render(<Messages {...props} />);
    const scroller = container.firstElementChild as HTMLElement;

    expect(scroller.firstElementChild).not.toHaveClass('scrolled');

    scroller.scrollTop = 10;
    fireEvent.scroll(scroller);
    expect(scroller.firstElementChild).toHaveClass('scrolled');

    scroller.scrollTop = 0;
    fireEvent.scroll(scroller);
    expect(scroller.firstElementChild).not.toHaveClass('scrolled');
});

test('Should call "scrollToBottom" overridden by a subclass when a message is added', () => {
    const spy = jest.fn();
    class ExtendedMessages extends Messages {
        scrollToBottom = spy;
    }

    const {rerender} = render(<ExtendedMessages {...props} />);
    expect(spy).not.toHaveBeenCalled();

    rerender(<ExtendedMessages {...props} messages={[selectedText, {...selectedText, text: 'Answer'}]} />);
    expect(screen.getByText('Answer')).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(1);
});
