import React from 'react';
import {action, extendObservable, toJS} from 'mobx';
import {extendable} from '../../compat/extendable';
import {Requester} from '../../services';
import {Overlay} from '../../components';
import Snackbar from '../../components/Snackbar';
import {translate} from '../../utils';
import {ACCOUNT_LIMIT_MESSAGE_KEYS, readMessageKey} from '../AiApplication/accountLimits';
import writingAssistantStyles from './writingAssistant.scss';
import Messages from './Messages';
import PromptInput from './PromptInput';
import type {ExpertType, MessageType, RequestErrorType} from './types';
import type {ComponentProps, ComponentType} from 'react';

type Props = {
    action?: ComponentType<any>,
    actionProps?: Record<string, any>,
    configuration: {
        experts: {
            [key: string]: ExpertType,
        },
    },
    contactEmail?: string | null | undefined,
    contentData?: Record<string, any> | null | undefined,
    dataPath?: string | null | undefined,
    locale: string,
    messages: {
        addMessage: string,
        contactAdmin: string,
        copiedToClipboard: string,
        experts: string,
        includeContentContext: string,
        includeContentContextInfo: string,
        initialMessage: string,
        morePredefinedPrompts: string,
        predefinedPrompts: string,
        requestFailed: string,
        requestFailedDescription: string,
        send: string,
        tryAgain: string,
        writingAssistant: string,
    },
    onConfirm: (text: string) => void,
    onDialogClose: () => void,
    resourceId?: (string | number) | null | undefined,
    resourceKey?: string | null | undefined,
    type: 'text_line' | 'text_area' | 'text_editor',
    url: string,
    value?: string,
    webspaceKey?: string | null | undefined,
};

type ExpertsButton = ComponentProps<typeof PromptInput>['experts'];

type PredefinedPrompts = NonNullable<ComponentProps<typeof PromptInput>['predefinedPrompts']>;

type Self = {
    accountLimit: string | null | undefined,
    addMessage: (message: MessageType) => void,
    canIncludeContentContext: boolean,
    currentValue: string,
    experts: Array<ExpertType>,
    expertsButton: ExpertsButton,
    handleAddMessage: (prompt: string, title?: string | null | undefined) => Promise<void>,
    handleContactAdminClick: () => void,
    handleDialogClose: () => void,
    handleErrorRetry: () => void,
    handleExpertSelect: (expert: string) => void,
    handleIncludeContentContextChange: (checked: boolean) => void,
    handleOnCopy: (text: string) => void,
    handleOnInsert: (text: string) => void,
    handleOnMessageClicked: (index: number) => void,
    handleOnRetry: (prompt: string, title: string) => void,
    handlePredefinedPromptButtonClick: (action: {name: string, prompt: string}) => void,
    handlePredefinedPromptSelectClick: (index: number) => void,
    handleRequestFailure: (
        error: Record<string, any>,
        prompt: string,
        title?: string | null | undefined
    ) => Promise<undefined>,
    handleSnackbarCloseClick: () => void,
    includeContentContext: boolean,
    lastResponse: Record<string, any> | undefined,
    loader: {
        commandTitle: string,
        expert: string,
    } | null | undefined,
    messages: Array<MessageType>,
    optimizeText: (prompt: string, title?: string | null | undefined) => Promise<{text: string} | undefined>,
    predefinedPrompts: PredefinedPrompts | undefined,
    props: Props,
    requestError: RequestErrorType | null | undefined,
    selectedExpert: string,
    snackbarMessage: string | undefined,
};

/**
 * @internal
 */
export default extendable(function WritingAssistant(props: Props, self: Self) {
    const {accountLimit} = self;
    const {
        action: Action,
        locale,
        contactEmail,
        messages: {
            writingAssistant: writingAssistantMessage,
            addMessage: addMessageMessage,
            contactAdmin: contactAdminMessage,
            experts: expertsMessage,
            includeContentContext: includeContentContextMessage,
            includeContentContextInfo: includeContentContextInfoMessage,
            requestFailed: requestFailedMessage,
            requestFailedDescription: requestFailedDescriptionMessage,
            send: sendMessage,
            tryAgain: tryAgainMessage,
        },
    } = props;

    const actionNode = Action ? (
        <Action
            {...(props.actionProps || {})}
            context={toJS(self.lastResponse)}
            source="writing_assistant"
        />
    ) : null;

    return (
        <Overlay
            onClose={self.handleDialogClose}
            onSnackbarCloseClick={self.handleSnackbarCloseClick}
            open={true}
            size="small"
            snackbarMessage={self.snackbarMessage}
            snackbarType="success"
            title={writingAssistantMessage}
        >
            {actionNode}

            <div className={writingAssistantStyles.content}>
                <div className={writingAssistantStyles.chat}>
                    <Messages
                        error={self.requestError && !self.accountLimit
                            ? {
                                actionLabel: tryAgainMessage,
                                message: requestFailedDescriptionMessage,
                                title: requestFailedMessage,
                            }
                            : undefined
                        }
                        isLoading={!!self.loader}
                        loader={self.loader}
                        locale={locale}
                        messages={toJS(self.messages)}
                        onCopy={self.handleOnCopy}
                        onErrorActionClick={self.handleErrorRetry}
                        onInsert={self.handleOnInsert}
                        onMessageClicked={self.handleOnMessageClicked}
                        onRetry={self.handleOnRetry}
                    />
                    {accountLimit &&
                        <div className={writingAssistantStyles.accountLimit}>
                            <Snackbar
                                actions={contactEmail
                                    ? [{label: contactAdminMessage, onClick: self.handleContactAdminClick}]
                                    : undefined
                                }
                                message={translate(accountLimit + '_description')}
                                title={translate(accountLimit)}
                                type="error"
                            />
                        </div>
                    }
                    <PromptInput
                        canIncludeContentContext={self.canIncludeContentContext}
                        disabled={!!self.accountLimit}
                        experts={self.expertsButton}
                        expertsLabel={expertsMessage}
                        includeContentContext={self.includeContentContext}
                        includeContentContextInfo={includeContentContextInfoMessage}
                        includeContentContextLabel={includeContentContextMessage}
                        isLoading={!!self.loader}
                        messages={{
                            addMessage: addMessageMessage,
                            send: sendMessage,
                        }}
                        onAddMessage={self.handleAddMessage}
                        onIncludeContentContextChange={self.handleIncludeContentContextChange}
                        predefinedPrompts={self.predefinedPrompts}
                    />
                </div>
            </div>
        </Overlay>
    );
}, {
    methods: {
        get accountLimit(): string | null | undefined {
            const messageKey = this.requestError?.messageKey;

            return messageKey && ACCOUNT_LIMIT_MESSAGE_KEYS.includes(messageKey) ? messageKey : undefined;
        },

        get canIncludeContentContext(): boolean {
            return !!this.props.contentData;
        },

        get experts(): Array<ExpertType> {
            return Object.values(this.props.configuration.experts);
        },

        get expertsButton(): ExpertsButton {
            if (this.experts.length === 1) {
                return {
                    name: 'experts',
                    type: 'text',
                    text: this.experts[0].name,
                };
            }

            return {
                name: 'experts',
                type: 'select',
                selected: this.selectedExpert,
                options: this.experts.map((expert: ExpertType): { id: string, name: string } => {
                    return {
                        id: expert.uuid,
                        name: expert.name,
                    };
                }),
                handleClick: this.handleExpertSelect,
            };
        },

        get predefinedPrompts(): PredefinedPrompts | undefined {
            const {
                configuration,
                messages: {
                    morePredefinedPrompts: morePredefinedPromptsMessage,
                    predefinedPrompts: predefinedPromptsMessage,
                },
            } = this.props;

            const predefinedPrompts = configuration.experts[this.selectedExpert].options.predefinedPrompts || [];

            return predefinedPrompts.length > 0 ? {
                label: predefinedPromptsMessage,
                moreLabel: morePredefinedPromptsMessage,
                options: predefinedPrompts.map((predefinedPrompt, index) => ({
                    icon: predefinedPrompt.icon,
                    id: index,
                    name: predefinedPrompt.name,
                })),
                handleClick: this.handlePredefinedPromptSelectClick,
            } : undefined;
        },
    },
    setup(self) {
        extendObservable(self, {
            messages: [],
            loader: undefined,
            selectedExpert: undefined,
            snackbarMessage: undefined,
            requestError: undefined,
            lastResponse: undefined,
            currentValue: undefined,
            includeContentContext: false,
        });

        self.handleAddMessage = action(async(prompt: string, title?: string | null | undefined) => {
            const {type} = self.props;

            if (self.accountLimit) {
                return;
            }

            const result = await self.optimizeText(prompt, title);

            if (!result) {
                return;
            }

            self.currentValue = result.text;

            self.addMessage(
                {
                    command: prompt,
                    title: title || prompt,
                    expert: self.props.configuration.experts[self.selectedExpert].name,
                    text: result.text,
                    type,
                    collapsed: false,
                    displayActions: true,
                }
            );
        });

        self.addMessage = action((message: MessageType) => {
            // index 0 is the selected text, which never collapses
            self.messages.forEach((olderMessage, index) => {
                if (index > 0) {
                    olderMessage.collapsed = true;
                }
            });

            self.messages = [...self.messages, message];
        });

        self.optimizeText = action(async(prompt: string, title?: string | null | undefined) => {
            const {
                locale,
                url,
            } = self.props;

            self.loader = {
                commandTitle: title ?? prompt,
                expert: self.props.configuration.experts[self.selectedExpert].name,
            };
            self.requestError = undefined;

            const body: Record<string, any> = {
                text: self.currentValue,
                message: prompt,
                expertUuid: self.selectedExpert,
                locale,
                resourceId: String(self.props.resourceId ?? ''),
                resourceKey: self.props.resourceKey ?? '',
                webspaceKey: self.props.webspaceKey,
            };

            if (self.includeContentContext && self.props.contentData) {
                body.data = toJS(self.props.contentData);
                body.dataPath = self.props.dataPath;
            }

            return Requester.post(url, body).then(action((data) => {
                self.loader = undefined;
                self.lastResponse = data;
                return data.response;
            })).catch((error) => self.handleRequestFailure(error, prompt, title));
        });

        self.handleRequestFailure = (error: Record<string, any>, prompt: string, title?: string | null | undefined) => {
            return readMessageKey(error).then(action((messageKey?: string | null | undefined) => {
                self.loader = undefined;
                self.lastResponse = {error};
                self.requestError = {messageKey, prompt, title};

                return undefined;
            }));
        };

        self.handleErrorRetry = action(() => {
            const requestError = self.requestError;

            if (!requestError) {
                return;
            }

            self.requestError = undefined;
            void self.handleAddMessage(requestError.prompt, requestError.title);
        });

        self.handleContactAdminClick = () => {
            const {contactEmail} = self.props;

            if (contactEmail) {
                window.location.href = 'mailto:' + contactEmail;
            }
        };

        self.handlePredefinedPromptButtonClick = (action: {name: string, prompt: string}) => {
            void self.handleAddMessage(action.prompt, action.name);
        };

        self.handlePredefinedPromptSelectClick = (index: number) => {
            const {configuration} = self.props;
            const predefinedPrompts = configuration.experts[self.selectedExpert].options.predefinedPrompts || [];

            self.handlePredefinedPromptButtonClick({
                name: predefinedPrompts[index].name,
                prompt: predefinedPrompts[index].prompt,
            });
        };

        self.handleExpertSelect = action((expert: string) => {
            self.selectedExpert = expert;
        });

        self.handleIncludeContentContextChange = action((checked: boolean) => {
            self.includeContentContext = checked;
            sessionStorage.setItem('sulu_admin.include_content_context', String(checked));
        });

        self.handleOnRetry = action((prompt: string, title: string) => {
            void self.handleAddMessage(prompt, title);
        });

        self.handleOnMessageClicked = action((index: number) => {
            self.messages[index].collapsed = !self.messages[index].collapsed;
        });

        self.handleDialogClose = action(() => {
            const {onDialogClose} = self.props;
            onDialogClose();
        });

        self.handleOnInsert = action((text: string) => {
            const {
                onConfirm,
            } = self.props;

            // We have to stop the propagation of the event to prevent the focus lose of the input / editor field
            window.event?.stopPropagation();
            onConfirm(text);
        });

        self.handleOnCopy = action((text: string) => {
            const {
                messages: {
                    copiedToClipboard: copiedToClipboardMessage,
                },
            } = self.props;

            void navigator.clipboard.writeText(text);
            self.snackbarMessage = copiedToClipboardMessage;
        });

        self.handleSnackbarCloseClick = action(() => {
            self.snackbarMessage = undefined;
        });

        self.selectedExpert = self.experts[0].uuid;
        self.includeContentContext =
            sessionStorage.getItem('sulu_admin.include_content_context') === 'true';
        // push initial message
        self.messages.push(
            {
                title: self.props.messages.initialMessage,
                text: self.props.value || '',
                type: self.props.type,
                collapsed: true,
                displayActions: false,
            }
        );

        self.currentValue = self.props.value || '';
    },
});
