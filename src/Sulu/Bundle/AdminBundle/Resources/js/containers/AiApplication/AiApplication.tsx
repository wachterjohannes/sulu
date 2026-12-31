import React from 'react';
import {action, extendObservable, toJS} from 'mobx';
import symfonyRouting from 'fos-jsrouting/router';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils';
import localizationStore from '../../stores/localizationStore';
import {FormInspector} from '../../containers';
import WritingAssistant from '../WritingAssistant';
import Translator from '../Translator';
import FeatureBadge from './FeatureBadge';
import ActionOverlay from './ActionOverlay';
import type {ExpertType} from '../WritingAssistant/types';
import type {CSSProperties} from 'react';

/* what a resource records about itself rather than about its content, across pages, articles and snippets */
const SYSTEM_FIELDS = [
    'author', 'authored', 'availableLocales', 'changed', 'changer', 'contentLocales', 'created', 'creator',
    'hasSub', 'id', 'internal', 'lastModified', 'lastModifiedEnabled', 'linked', 'localizedTemplate',
    'navContexts', 'nodeState', 'nodeType', 'order', 'originTemplate', 'parentUuid', 'path', 'published',
    'publishedState', 'shadowBaseLanguage', 'shadowLocales', 'shadowOn', 'template', 'webspace',
];

type Props = {
    feedback: {
        enabled: boolean,
        formKey: string,
        route: string,
    } | null | undefined,
    htmlFieldTypes: Array<string>,
    textFieldTypes: Array<string>,
    translation: {
        enabled: boolean,
        route: string,
        sourceLanguages: Array<{
            label: string,
            locale: string,
        }>,
        targetLanguages: Array<{
            label: string,
            locale: string,
        }>,
    },
    writingAssistant: {
        contactEmail?: string | null | undefined,
        enabled: boolean,
        experts: {
            [key: string]: ExpertType,
        },
        route: string,
    },
};

type Self = {
    actionUrl: string | undefined,
    canonicalFieldType: (schemaType: string) => 'text_line' | 'text_area' | 'text_editor',
    contentData: Record<string, any> | null | undefined,
    delta: number,
    closeOverlay: () => void,
    handleGlobalClick: (event: Event) => void,
    handleScrollResize: () => void,
    handleSuluFocus: (event: Event) => void,
    handleTranslateClose: () => void,
    handleTranslateConfirm: (translatedText: string) => void,
    handleTranslateOpen: () => void,
    handleWritingAssistantClose: () => void,
    handleWritingAssistantConfirm: (optimizedText: string) => void,
    handleWritingAssistantOpen: () => void,
    hasFocus: boolean,
    insertText: (text: string) => void,
    isInsideBlock: (formInspector: FormInspector, schemaPath: string) => boolean,
    isRelevantElement: (element: HTMLElement) => boolean,
    moveCursorToEnd: (element: HTMLInputElement) => void,
    position: CSSProperties,
    props: Props,
    selectedComponent: {
        dataPath: string,
        formInspector: FormInspector,
        getValue: () => string,
        isInsideBlock: boolean,
        name: string,
        schemaType: string,
        setValue: (value: string) => void,
    },
    selectedElement: HTMLElement,
    selectedRect: ClientRect,
    selectedText: string,
    setFocus: (focused: boolean) => void,
    suggestedLocales: Array<string>,
    translateIdentifier: number | null | undefined,
    translateOpen: boolean,
    translationUrl: string,
    writingAssistantIdentifier: number | null | undefined,
    writingAssistantOpen: boolean,
    writingAssistantUrl: string,
};

/**
 * @internal
 */
export default extendable(function AiApplication(props: Props, self: Self) {
    const {
        writingAssistant: {
            enabled: writingAssistantEnabled,
        },
        translation: {
            enabled: translationEnabled,
        },
    } = props;

    if (!self.hasFocus
        && !self.writingAssistantOpen
        && !self.translateOpen
    ) {
        return null;
    }

    const locale = self.selectedComponent.formInspector.locale?.get().toLowerCase();
    if (!locale) {
        return null;
    }

    const schemaType = self.selectedComponent?.schemaType || 'text_line';
    if (!props.textFieldTypes.includes(schemaType)
        && !props.htmlFieldTypes.includes(schemaType)
    ) {
        return null;
    }

    const canonicalType = self.canonicalFieldType(schemaType);

    return (
        <div style={self.position}>
            {!self.writingAssistantOpen && !self.translateOpen && (
                <FeatureBadge
                    messages={{
                        translate: translate('sulu_admin.translator'),
                        writingAssistant: translate('sulu_admin.writing_assistant'),
                    }}
                    onTranslateClick={translationEnabled ? self.handleTranslateOpen : undefined}
                    onWritingAssistantClick={writingAssistantEnabled ? self.handleWritingAssistantOpen : undefined}
                    skin={self.selectedComponent.isInsideBlock ? 'gray' : 'white'}
                />
            )}
            {self.writingAssistantOpen && writingAssistantEnabled && (
                <WritingAssistant
                    action={props.feedback?.enabled ? ActionOverlay : undefined}
                    actionProps={{
                        formKey: props.feedback?.formKey,
                        url: self.actionUrl,
                    }}
                    configuration={props.writingAssistant}
                    contactEmail={props.writingAssistant.contactEmail}
                    contentData={self.contentData}
                    dataPath={self.selectedComponent.dataPath}
                    locale={locale}
                    messages={{
                        addMessage: translate('sulu_admin.writing_assistant_prompt_placeholder'),
                        contactAdmin: translate('sulu_admin.contact_admin'),
                        copiedToClipboard: translate('sulu_admin.sucessfully_copied_to_clipboard'),
                        experts: translate('sulu_admin.experts'),
                        includeContentContext: translate('sulu_admin.include_content_context'),
                        includeContentContextInfo: translate('sulu_admin.include_content_context_info'),
                        initialMessage: translate('sulu_admin.selected_text'),
                        morePredefinedPrompts: translate('sulu_admin.more_predefined_prompts'),
                        predefinedPrompts: translate('sulu_admin.predefined_prompts'),
                        requestFailed: translate('sulu_admin.request_failed'),
                        requestFailedDescription: translate('sulu_admin.request_failed_description'),
                        send: translate('sulu_admin.send'),
                        tryAgain: translate('sulu_admin.try_again'),
                        writingAssistant: translate('sulu_admin.writing_assistant'),
                    }}
                    onConfirm={self.handleWritingAssistantConfirm}
                    onDialogClose={self.handleWritingAssistantClose}
                    resourceId={self.selectedComponent.formInspector.id}
                    resourceKey={self.selectedComponent.formInspector.resourceKey}
                    type={canonicalType}
                    url={self.writingAssistantUrl}
                    value={self.selectedText}
                    webspaceKey={self.selectedComponent.formInspector.options?.webspace}
                />
            )}
            {self.translateOpen && translationEnabled && (
                <Translator
                    action={props.feedback?.enabled ? ActionOverlay : undefined}
                    actionProps={{
                        formKey: props.feedback?.formKey,
                        url: self.actionUrl,
                    }}
                    contactEmail={props.writingAssistant.contactEmail}
                    locale={locale}
                    messages={{
                        allLanguages: translate('sulu_admin.all_languages'),
                        contactAdmin: translate('sulu_admin.contact_admin'),
                        title: translate('sulu_admin.translator'),
                        insert: translate('sulu_admin.insert'),
                        detected: translate('sulu_admin.detected'),
                        errorTranslatingText: translate('sulu_admin.translator_error'),
                        searchLanguages: translate('sulu_admin.search_languages'),
                        sourceLanguage: translate('sulu_admin.source_language'),
                        targetLanguage: translate('sulu_admin.target_language'),
                        suggestedLanguages: translate('sulu_admin.suggested_languages'),
                    }}
                    onConfirm={self.handleTranslateConfirm}
                    onDialogClose={self.handleTranslateClose}
                    resourceId={self.selectedComponent.formInspector.id}
                    resourceKey={self.selectedComponent.formInspector.resourceKey}
                    sourceLanguages={props.translation.sourceLanguages}
                    suggestedLocales={self.suggestedLocales}
                    targetLanguages={props.translation.targetLanguages}
                    type={canonicalType}
                    url={self.translationUrl}
                    value={self.selectedText}
                    webspaceKey={self.selectedComponent.formInspector.options?.webspace}
                />
            )}
        </div>
    );
}, {
    defaultProps: {
        htmlFieldTypes: ['text_editor'],
        textFieldTypes: ['text_line', 'text_area'],
    },
    methods: {
        componentDidMount() {
            ['scroll', 'resize'].forEach((eventName) => {
                window.addEventListener(eventName, this.handleScrollResize, true);
            });

            document.addEventListener('sulu.focus', this.handleSuluFocus);
            document.addEventListener('click', this.handleGlobalClick);
        },

        componentWillUnmount() {
            ['scroll', 'resize'].forEach((eventName) => {
                window.removeEventListener(eventName, this.handleScrollResize, true);
            });

            document.removeEventListener('sulu.focus', this.handleSuluFocus);
            document.removeEventListener('click', this.handleGlobalClick);
        },

        isRelevantElement(element: HTMLElement) {
            return element.matches('input, textarea, [contenteditable]')
                || !!element.closest('[contenteditable]');
        },

        isInsideBlock(formInspector: FormInspector, schemaPath: string) {
            const parts = schemaPath.split('/');

            for (let i = 2; i < parts.length; i++) {
                const path = '/' + parts.slice(1, i).join('/');

                try {
                    const schema = formInspector.getSchemaEntryByPath(path);
                    if (schema?.type === 'block') {
                        return true;
                    }
                } catch (e) {
                    return false;
                }
            }

            return false;
        },

        get position(): CSSProperties {
            return {
                position: 'absolute',
                bottom: this.selectedRect ? (window.innerHeight - this.selectedRect.top + this.delta) + 'px' : 0,
                right: this.selectedRect ? (window.innerWidth - this.selectedRect.right) + 'px' : 0,
            };
        },

        get delta(): number {
            const schemaType = this.selectedComponent?.schemaType;
            if (schemaType && this.canonicalFieldType(schemaType) === 'text_editor') {
                return 50;
            }

            return 5;
        },

        canonicalFieldType(schemaType: string): 'text_line' | 'text_area' | 'text_editor' {
            if (schemaType === 'text_line' || schemaType === 'text_area' || schemaType === 'text_editor') {
                return schemaType;
            }

            if (this.props.htmlFieldTypes.includes(schemaType)) {
                return 'text_editor';
            }

            return 'text_line';
        },

        get writingAssistantUrl(): string {
            return symfonyRouting.generate(this.props.writingAssistant.route, {
                chatId: this.writingAssistantIdentifier,
            });
        },

        get translationUrl(): string {
            return symfonyRouting.generate(this.props.translation.route, {
                translateId: this.translateIdentifier,
            });
        },

        get suggestedLocales(): Array<string> {
            return localizationStore.localizations.map((localization) => localization.locale);
        },

        // the whole record is offered, not just the fields of the open tab: writing SEO text needs the page content,
        // which the SEO form does not describe. everything collected here ends up verbatim in the prompt, so the
        // bookkeeping the resource carries alongside its content is left out
        get contentData(): Record<string, any> | null | undefined {
            const data = this.selectedComponent?.formInspector?.formStore?.data;
            if (!data) {
                return undefined;
            }

            const contentData = {};

            Object.keys(data).forEach((key) => {
                if (key.startsWith('_') || SYSTEM_FIELDS.includes(key)) {
                    return;
                }

                const value = toJS(data[key]);
                if (value !== undefined && value !== null && value !== '') {
                    contentData[key] = value;
                }
            });

            return Object.keys(contentData).length > 0 ? contentData : undefined;
        },

        get actionUrl(): string | undefined {
            if (!this.props.feedback) {
                return undefined;
            }

            return symfonyRouting.generate(this.props.feedback.route);
        },
    },
    setup(self) {
        extendObservable(self, {
            selectedComponent: undefined,
            selectedText: undefined,
            selectedRect: undefined,
            selectedElement: undefined,
            writingAssistantOpen: false,
            translateOpen: false,
            hasFocus: false,
            writingAssistantIdentifier: undefined,
            translateIdentifier: undefined,
        });

        self.handleScrollResize = action(() => {
            if (self.selectedElement && self.selectedElement.parentElement) {
                self.selectedRect = self.selectedElement.parentElement.getBoundingClientRect();
            }
        });

        self.handleSuluFocus = action((event: Event) => {
            if (self.translateOpen || self.writingAssistantOpen || !(event.target instanceof HTMLElement)) {
                return;
            }

            self.selectedElement = event.target;
            if (self.selectedElement.parentElement) {
                self.selectedRect = self.selectedElement.parentElement.getBoundingClientRect();
            }

            const detail: {
                dataPath: string,
                formInspector: FormInspector,
                getValue: () => string,
                schemaPath: string,
                schemaType: string,
                setValue: (value: string) => void,
            } = (event as CustomEvent).detail;
            if (!detail) {
                return;
            }

            self.selectedComponent = {
                dataPath: detail.dataPath,
                formInspector: detail.formInspector,
                getValue: detail.getValue,
                isInsideBlock: self.isInsideBlock(detail.formInspector, detail.schemaPath),
                name: detail.schemaPath.split('/').slice(0, -1)[0],
                schemaType: detail.schemaType,
                setValue: detail.setValue,
            };
            self.selectedText = self.selectedComponent.getValue();
            self.setFocus(true);
        });

        self.handleGlobalClick = action((event: Event) => {
            if ((event.target instanceof HTMLElement) && !self.isRelevantElement(event.target)) {
                self.hasFocus = false;
            }
        });

        self.setFocus = action((focused: boolean) => {
            self.hasFocus = focused;
        });

        self.moveCursorToEnd = (element: HTMLInputElement) => {
            element.focus();
            if (typeof element.selectionStart === 'number') {
                // For input and textarea elements
                element.selectionStart = element.selectionEnd = element.value.length;
            } else if (window.getSelection && document.createRange) {
                // For contenteditable elements
                const range = document.createRange();
                range.selectNodeContents(element);
                range.collapse(false);
                const selection = window.getSelection();
                selection?.removeAllRanges();
                selection?.addRange(range);
            }
        };

        // only one of the two overlays can be open at a time
        self.closeOverlay = () => {
            self.selectedText = self.selectedComponent.getValue();
            self.writingAssistantOpen = false;
            self.translateOpen = false;
            self.setFocus(false);
        };

        self.insertText = (text: string) => {
            self.selectedComponent.setValue(text);

            if (self.selectedElement instanceof HTMLInputElement) {
                self.moveCursorToEnd(self.selectedElement);
            }

            self.writingAssistantOpen = false;
            self.translateOpen = false;
            self.setFocus(true);
        };

        self.handleWritingAssistantClose = action(() => {
            self.closeOverlay();
        });

        self.handleWritingAssistantConfirm = action((optimizedText: string) => {
            self.insertText(optimizedText);
        });

        self.handleTranslateClose = action(() => {
            self.closeOverlay();
        });

        self.handleTranslateConfirm = action((translatedText: string) => {
            self.insertText(translatedText);
        });

        self.handleWritingAssistantOpen = action(() => {
            self.selectedText = self.selectedComponent.getValue();

            self.writingAssistantOpen = true;
            self.writingAssistantIdentifier = Math.floor(Math.random() * 10000000);
        });

        self.handleTranslateOpen = action(() => {
            self.selectedText = self.selectedComponent.getValue();

            self.translateOpen = true;
            self.translateIdentifier = Math.floor(Math.random() * 10000000);
        });
    },
});
