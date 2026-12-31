import React from 'react';
import {action, extendObservable} from 'mobx';
import {extendable} from '../../compat/extendable';
import {Button, Checkbox, DropdownButton, Icon, Input, SingleSelect} from '../../components';
import Tooltip from '../../components/Tooltip';
import promptInputStyles from './prompt-input.scss';
import type {ReactNode} from 'react';

type Props = {
    canIncludeContentContext?: boolean,
    disabled?: boolean,
    experts: {
        name: string,
        text: string,
        type: 'text',
    } | {
        handleClick?: (arg0: string) => void,
        name: string,
        options: Array<{ id: string, name: string }>,
        selected: string,
        type: 'select',
    },
    expertsLabel: string,
    includeContentContext?: boolean,
    includeContentContextInfo?: string,
    includeContentContextLabel?: string,
    isLoading: boolean,
    messages: {
        addMessage: string,
        send: string,
    },
    onAddMessage: (text: string) => Promise<void>,
    onIncludeContentContextChange?: (checked: boolean) => void,
    predefinedPrompts: {
        handleClick: (index: number) => void,
        label: string,
        moreLabel: string,
        options: Array<{
            icon?: string | null | undefined,
            id: number,
            name: string,
        }>,
    } | null | undefined,
};

const DEFAULT_PREDEFINED_PROMPT_ICON = 'fa-terminal';
const VISIBLE_PREDEFINED_PROMPTS = 3;

type Self = {
    handleInputChange: (message?: string | null | undefined) => void,
    handleKeyPress: (key?: string | null | undefined) => void,
    handleSendMessage: () => void,
    messageInput: string,
    props: Props,
    renderContentContextCheckbox: () => ReactNode,
    renderExperts: () => ReactNode,
    renderPredefinedPrompts: () => ReactNode,
};

/**
 * @internal
 */
export default extendable(function PromptInput(props: Props, self: Self) {
    const {
        disabled,
        expertsLabel,
        messages: {
            addMessage: addMessageMessage,
            send: sendMessage,
        },
    } = props;

    return (
        <div className={promptInputStyles.inputContainer}>
            <div className={promptInputStyles.options}>
                <span className={promptInputStyles.label}>{expertsLabel}:</span>
                {self.renderExperts()}
                {self.renderContentContextCheckbox()}
            </div>
            <div className={promptInputStyles.panel}>
                {self.renderPredefinedPrompts()}
                <div className={promptInputStyles.input}>
                    <Input
                        disabled={disabled}
                        onChange={self.handleInputChange}
                        onKeyPress={self.handleKeyPress}
                        placeholder={addMessageMessage}
                        type="text"
                        value={self.messageInput}
                    />
                    <Button
                        disabled={disabled || (self.messageInput?.trim() ?? '') === ''}
                        onClick={self.handleSendMessage}
                        skin="primary"
                    >{sendMessage}</Button>
                </div>
            </div>
        </div>
    );
}, {
    setup(self) {
        extendObservable(self, {
            messageInput: '',
        });

        self.handleInputChange = action((message?: string | null | undefined) => {
            self.messageInput = message || '';
        });

        self.handleSendMessage = action(() => {
            const {disabled, onAddMessage} = self.props;

            if (disabled) {
                return;
            }

            const messageInput = self.messageInput.trim();
            self.messageInput = '';
            if (messageInput !== '') {
                void onAddMessage(messageInput);
            }
        });

        self.handleKeyPress = (key?: string | null | undefined) => {
            if (key === 'Enter') {
                self.handleSendMessage();
            }
        };

        self.renderExperts = () => {
            const {disabled, experts} = self.props;

            if (experts.type !== 'select') {
                return <span className={promptInputStyles.singleExpert}>{experts.text}</span>;
            }

            return (
                <div className={promptInputStyles.expertSelect}>
                    <SingleSelect disabled={disabled} onChange={experts.handleClick} value={experts.selected}>
                        {experts.options.map((option) => (
                            <SingleSelect.Option key={option.id} value={option.id}>
                                {option.name}
                            </SingleSelect.Option>
                        ))}
                    </SingleSelect>
                </div>
            );
        };

        self.renderPredefinedPrompts = () => {
            const {disabled, isLoading, predefinedPrompts} = self.props;

            if (!predefinedPrompts || predefinedPrompts.options.length === 0) {
                return null;
            }

            // the most used prompts stay within reach, the rest would otherwise wrap into additional rows
            const buttons = predefinedPrompts.options.slice(0, VISIBLE_PREDEFINED_PROMPTS);
            const remaining = predefinedPrompts.options.slice(VISIBLE_PREDEFINED_PROMPTS);

            return (
                <div className={promptInputStyles.predefinedPrompts}>
                    <span className={promptInputStyles.label}>{predefinedPrompts.label}:</span>
                    {buttons.map((option) => (
                        <Button
                            disabled={disabled || isLoading}
                            icon={option.icon || DEFAULT_PREDEFINED_PROMPT_ICON}
                            key={option.id}
                            onClick={predefinedPrompts.handleClick}
                            size="small"
                            skin="secondary"
                            value={option.id}
                        >{option.name}</Button>
                    ))}
                    {remaining.length > 0 &&
                        <DropdownButton
                            icon={DEFAULT_PREDEFINED_PROMPT_ICON}
                            label={predefinedPrompts.moreLabel}
                            skin="secondary"
                        >
                            {remaining.map((option) => (
                                <DropdownButton.Item
                                    disabled={disabled || isLoading}
                                    key={option.id}
                                    onClick={predefinedPrompts.handleClick}
                                    value={option.id}
                                >
                                    {option.name}
                                </DropdownButton.Item>
                            ))}
                        </DropdownButton>
                    }
                </div>
            );
        };

        self.renderContentContextCheckbox = () => {
            const {
                canIncludeContentContext,
                disabled,
                includeContentContext,
                includeContentContextInfo,
                includeContentContextLabel,
                onIncludeContentContextChange,
            } = self.props;

            if (!canIncludeContentContext) {
                return null;
            }

            return (
                <div className={promptInputStyles.contentContextCheckbox}>
                    <Checkbox
                        checked={includeContentContext}
                        disabled={disabled}
                        onChange={onIncludeContentContextChange}
                        size="small"
                    >
                        {includeContentContextLabel}
                    </Checkbox>
                    {includeContentContextInfo &&
                        <Tooltip label={includeContentContextInfo}>
                            <Icon className={promptInputStyles.infoIcon} name="su-exclamation-circle" />
                        </Tooltip>
                    }
                </div>
            );
        };
    },
});
