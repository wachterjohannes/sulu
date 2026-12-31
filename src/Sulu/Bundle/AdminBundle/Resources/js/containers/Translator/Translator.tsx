import React from 'react';
import debounce from 'debounce';
import {action, extendObservable, toJS} from 'mobx';
import {extendable} from '../../compat/extendable';
import {Overlay} from '../../components';
import Snackbar from '../../components/Snackbar';
import {Requester} from '../../services';
import {translate} from '../../utils';
import {ACCOUNT_LIMIT_MESSAGE_KEYS, readMessageKey} from '../AiApplication/accountLimits';
import translatorStyles from './translator.scss';
import Input from './Input';
import LanguageSelect from './LanguageSelect';
import type {LanguageType} from './types';
import type {ComponentType} from 'react';

type Props = {
    action?: ComponentType<any>,
    actionProps?: Record<string, any>,
    contactEmail?: string | null | undefined,
    locale: string,
    messages: {
        allLanguages: string,
        contactAdmin: string,
        detected: string,
        errorTranslatingText: string,
        insert: string,
        searchLanguages: string,
        sourceLanguage: string,
        suggestedLanguages: string,
        targetLanguage: string,
        title: string,
    },
    onConfirm: (text: string) => void,
    onDialogClose: () => void,
    resourceId?: (string | number) | null | undefined,
    resourceKey?: string | null | undefined,
    sourceLanguages: Array<LanguageType>,
    suggestedLocales: Array<string>,
    targetLanguages: Array<LanguageType>,
    type: 'text_line' | 'text_area' | 'text_editor',
    url: string,
    value?: string,
    webspaceKey?: string | null | undefined,
};

type Self = {
    accountLimit: string | null | undefined,
    handleClose: () => void,
    handleConfirm: () => void,
    handleContactAdminClick: () => void,
    handleSnackbarCloseClick: () => void,
    handleSourceLanguageChanged: (locale: string) => void,
    handleSourceTextChanged: (text: string) => void,
    handleTargetLanguageChanged: (locale: string) => void,
    lastResponse: Record<string, any> | undefined,
    loading: boolean,
    props: Props,
    snackbarMessage: { message: string, type: 'error' } | null | undefined,
    sourceLanguage: string | undefined,
    sourceSelectedOnce: boolean,
    sourceText: string | undefined,
    targetLanguage: string,
    targetText: string,
    translateText: () => void,
};

/**
 * @internal
 */
export default extendable(function Translator(props: Props, self: Self) {
    const {accountLimit} = self;
    const {
        contactEmail,
        type,
        sourceLanguages,
        suggestedLocales,
        targetLanguages,
        action: Action,
        messages: {
            allLanguages: allLanguagesMessage,
            contactAdmin: contactAdminMessage,
            title: titleMessage,
            insert: insertMessage,
            detected: detectedMessage,
            searchLanguages: searchLanguagesMessage,
            sourceLanguage: sourceLanguageMessage,
            suggestedLanguages: suggestedLanguagesMessage,
            targetLanguage: targetLanguageMessage,
        },
    } = props;

    const languageSelectMessages = {
        allLanguages: allLanguagesMessage,
        searchLanguages: searchLanguagesMessage,
        suggestedLanguages: suggestedLanguagesMessage,
    };

    const actionNode = Action ? (
        <Action
            {...(props.actionProps || {})}
            context={toJS(self.lastResponse)}
            source="translator"
        />
    ) : null;

    return (
        <Overlay
            confirmDisabled={self.targetText === '' || !!self.accountLimit}
            confirmLoading={self.loading}
            confirmText={insertMessage}
            onClose={self.handleClose}
            onConfirm={self.handleConfirm}
            onSnackbarCloseClick={self.handleSnackbarCloseClick}
            open={true}
            size="small"
            snackbarMessage={self.snackbarMessage?.message}
            snackbarType={self.snackbarMessage?.type}
            title={titleMessage}
        >
            {actionNode}

            <div className={translatorStyles.translator}>
                <div className={translatorStyles.column}>
                    <div className={translatorStyles.select}>
                        <LanguageSelect
                            ariaLabel={sourceLanguageMessage}
                            languages={sourceLanguages}
                            messages={languageSelectMessages}
                            onChange={self.handleSourceLanguageChanged}
                            suffix={self.sourceSelectedOnce ? undefined : detectedMessage}
                            suggestedLocales={suggestedLocales}
                            value={self.sourceLanguage}
                        />
                    </div>
                    <Input
                        onChange={self.handleSourceTextChanged}
                        text={self.sourceText || ''}
                        type={type}
                    />
                </div>
                <div className={translatorStyles.column}>
                    <div className={translatorStyles.select}>
                        <LanguageSelect
                            ariaLabel={targetLanguageMessage}
                            languages={targetLanguages}
                            messages={languageSelectMessages}
                            onChange={self.handleTargetLanguageChanged}
                            suggestedLocales={suggestedLocales}
                            value={self.targetLanguage}
                        />
                    </div>
                    <Input
                        text={self.targetText}
                        type={type}
                    />
                </div>
            </div>
            {accountLimit &&
                <div className={translatorStyles.accountLimit}>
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
        </Overlay>
    );
}, {
    methods: {
        componentDidMount: action(function(this: Self) {
            this.targetLanguage = this.props.locale;
            this.sourceText = this.props.value;

            this.translateText();
        }),
    },
    setup(self) {
        extendObservable(self, {
            snackbarMessage: undefined,
            accountLimit: undefined,
            loading: false,
            sourceText: '',
            targetText: '',
            sourceLanguage: undefined,
            sourceSelectedOnce: false,
            targetLanguage: undefined,
            lastResponse: undefined,
        });

        self.handleClose = action(() => {
            const {onDialogClose} = self.props;

            onDialogClose();
        });

        self.handleConfirm = action(() => {
            const {
                onConfirm,
            } = self.props;

            // We have to stop the propagation of the event to prevent the focus lose of the input / editor field
            window.event?.stopPropagation();

            onConfirm(self.targetText);
        });

        self.handleSnackbarCloseClick = action(() => {
            self.snackbarMessage = undefined;
        });

        self.handleSourceTextChanged = action((text: string) => {
            self.sourceText = text;

            self.translateText();
        });

        self.handleContactAdminClick = () => {
            const {contactEmail} = self.props;

            if (contactEmail) {
                window.location.href = 'mailto:' + contactEmail;
            }
        };

        self.translateText = debounce(action(() => {
            const {
                url,
                type,
                resourceId,
                resourceKey,
                webspaceKey,
                messages: {
                    errorTranslatingText: errorTranslatingTextMessage,
                },
            } = self.props;

            if (self.accountLimit) {
                return;
            }

            self.loading = true;
            self.lastResponse = undefined;

            return Requester.post(
                url,
                {
                    text: self.sourceText,
                    sourceLanguage: self.sourceLanguage,
                    targetLanguage: self.targetLanguage,
                    type,
                    resourceId,
                    resourceKey,
                    webspaceKey,
                }
            ).then(action((data: {
                response: {
                    sourceLanguage: string,
                    targetLanguage: string,
                    text: string,
                },
            }) => {
                self.loading = false;
                self.targetText = data.response.text;
                self.lastResponse = data;

                self.targetLanguage = data.response.targetLanguage.toLowerCase();
                self.sourceLanguage = data.response.sourceLanguage.toLowerCase();

                return data;
            })).catch(action((error) => {
                self.loading = false;
                self.lastResponse = {error};

                return readMessageKey(error).then(action((messageKey?: string | null | undefined) => {
                    if (messageKey && ACCOUNT_LIMIT_MESSAGE_KEYS.includes(messageKey)) {
                        self.accountLimit = messageKey;

                        return;
                    }

                    self.snackbarMessage = {
                        message: errorTranslatingTextMessage,
                        type: 'error',
                    };
                }));
            }));
        }), 500);

        self.handleSourceLanguageChanged = action((locale: string) => {
            self.sourceLanguage = locale;
            self.sourceSelectedOnce = true;

            self.translateText();
        });

        self.handleTargetLanguageChanged = action((locale: string) => {
            self.targetLanguage = locale;

            self.translateText();
        });
    },
});
