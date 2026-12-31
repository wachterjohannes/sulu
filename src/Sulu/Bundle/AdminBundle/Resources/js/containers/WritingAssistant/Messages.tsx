import React from 'react';
import classNames from 'classnames';
import {extendObservable} from 'mobx';
import {extendable} from '../../compat/extendable';
import Snackbar from '../../components/Snackbar';
import Message from './Message';
import Loader from './Loader';
import messagesStyles from './messages.scss';
import type {MessageType} from './types';
import type {ReactNode} from 'react';

type Props = {
    error: {
        actionLabel: string,
        message: string,
        title: string,
    } | null | undefined,
    isLoading: boolean,
    loader: {
        commandTitle: string,
        expert: string,
    } | null | undefined,
    locale: string,
    messages: Array<MessageType>,
    onCopy: (text: string) => void,
    onErrorActionClick: () => void,
    onInsert: (text: string) => void,
    onMessageClicked: (index: number) => void,
    onRetry: (prompt: string, title: string) => void,
};

type State = {
    scrolled: boolean,
};

type Self = {
    bottomRef: HTMLElement | null | undefined,
    handleMessageClicked: (index: number) => void,
    handleMessageCopyClicked: (text: string) => void,
    handleMessageInsertClicked: (text: string) => void,
    handleMessageRetryClicked: (index: number) => void,
    handleScroll: () => void,
    props: Props,
    renderMessages: (messages: Array<MessageType>, offset?: number) => ReactNode,
    scrollRef: HTMLElement | null | undefined,
    scrollToBottom: () => void,
    setBottomRef: (ref?: HTMLElement | null | undefined) => void,
    setScrollRef: (ref?: HTMLElement | null | undefined) => void,
    state: State,
};

/**
 * @internal
 */
export default extendable(function Messages(props: Props, self: Self) {
    const {
        error,
        messages,
        loader,
        onErrorActionClick,
    } = props;

    const loaderNode = loader ? <Loader {...loader} /> : undefined;

    return (
        <div className={messagesStyles.messages} onScroll={self.handleScroll} ref={self.setScrollRef}>
            <div
                className={classNames(
                    messagesStyles.selectedText,
                    {[messagesStyles.scrolled]: self.state.scrolled}
                )}
            >
                {self.renderMessages([messages[0]])}
            </div>
            {self.renderMessages(messages.slice(1), 1)}
            {loaderNode}
            {error &&
                <div className={messagesStyles.error}>
                    <Snackbar
                        actions={[{label: error.actionLabel, onClick: onErrorActionClick}]}
                        icon="su-exclamation-triangle"
                        message={error.message}
                        title={error.title}
                        type="warning"
                    />
                </div>
            }
            <div ref={self.setBottomRef} />
        </div>
    );
}, {
    methods: {
        componentDidUpdate(prevProps: Props) {
            const {error, isLoading, messages} = this.props;

            const appeared = messages.length !== prevProps.messages.length
                || isLoading !== prevProps.isLoading
                || !!error !== !!prevProps.error;

            if (appeared) {
                this.scrollToBottom();
            }
        },
    },
    setup(self) {
        extendObservable(self, {state: {scrolled: false}});

        self.setBottomRef = (ref?: HTMLElement | null | undefined) => {
            self.bottomRef = ref;
        };

        self.setScrollRef = (ref?: HTMLElement | null | undefined) => {
            self.scrollRef = ref;
        };

        // the fade below the selected text is only meaningful once an answer actually moves out of view
        self.handleScroll = () => {
            const scrolled = (self.scrollRef?.scrollTop ?? 0) > 0;

            if (scrolled !== self.state.scrolled) {
                self.state = {scrolled};
            }
        };

        /**
         * The prompt sticks to the bottom of the scroll container, which is why the container is scrolled
         * instead of the last element.
         */
        self.scrollToBottom = () => {
            let scroller = self.bottomRef?.parentElement;

            while (scroller && scroller.scrollHeight <= scroller.clientHeight) {
                scroller = scroller.parentElement;
            }

            scroller?.scrollTo({top: scroller.scrollHeight, behavior: 'smooth'});
        };

        self.handleMessageCopyClicked = (text: string) => {
            const {onCopy} = self.props;
            onCopy(text);
        };

        self.handleMessageRetryClicked = (index: number) => {
            const {onRetry, messages} = self.props;

            onRetry(messages[index].command || '', messages[index].title || '');
        };

        self.handleMessageInsertClicked = (text: string) => {
            const {onInsert} = self.props;
            onInsert(text);
        };

        self.handleMessageClicked = (index: number) => {
            const {onMessageClicked} = self.props;
            onMessageClicked(index);
        };

        self.renderMessages = (messages: Array<MessageType>, offset: number = 0) => {
            return messages.map((message: MessageType, index: number) => (
                <Message
                    collapsed={index + offset > 0 ? message.collapsed : false}
                    command={message.command || ''}
                    displayActions={message.displayActions || false}
                    expert={message.expert}
                    index={index + offset}
                    isLoading={self.props.isLoading}
                    key={index + offset}
                    locale={self.props.locale}
                    onClick={index + offset > 0 ? self.handleMessageClicked : undefined}
                    onCopy={self.handleMessageCopyClicked}
                    onInsert={self.handleMessageInsertClicked}
                    onRetry={self.handleMessageRetryClicked}
                    text={message.text}
                    title={message.title || message.command}
                    type={message.type}
                />
            ));
        };
    },
});
