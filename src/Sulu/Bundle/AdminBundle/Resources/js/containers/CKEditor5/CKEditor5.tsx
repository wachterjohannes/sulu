import React from 'react';
import log from 'loglevel';
import {Alignment} from '@ckeditor/ckeditor5-alignment';
import {Bold, Code, Italic, Strikethrough, Subscript, Superscript, Underline} from '@ckeditor/ckeditor5-basic-styles';
import {ClassicEditor} from '@ckeditor/ckeditor5-editor-classic';
import {Essentials} from '@ckeditor/ckeditor5-essentials';
import {Heading} from '@ckeditor/ckeditor5-heading';
import {TextPartLanguage} from '@ckeditor/ckeditor5-language';
import {List} from '@ckeditor/ckeditor5-list';
import {Paragraph} from '@ckeditor/ckeditor5-paragraph';
import {Table, TableToolbar} from '@ckeditor/ckeditor5-table';
import {extendable} from '../../compat/extendable';
import userStore from '../../stores/userStore';
import {translate} from '../../utils/Translator';
import {addPTags, removePTags} from './utils';
import ExternalLinkPlugin from './plugins/ExternalLinkPlugin';
import InternalLinkPlugin from './plugins/InternalLinkPlugin';
import TextPartLanguageVisibility from './plugins/TextPartLanguageVisibility';
import configRegistry from './registries/configRegistry';
import pluginRegistry from './registries/pluginRegistry';
import type {IObservableValue} from 'mobx';

import '@ckeditor/ckeditor5-ui/dist/index.css';
import '@ckeditor/ckeditor5-editor-classic/dist/index.css';
import '@ckeditor/ckeditor5-alignment/dist/index.css';
import '@ckeditor/ckeditor5-basic-styles/dist/index.css';
import '@ckeditor/ckeditor5-essentials/dist/index.css';
import '@ckeditor/ckeditor5-heading/dist/index.css';
import '@ckeditor/ckeditor5-language/dist/index.css';
import '@ckeditor/ckeditor5-list/dist/index.css';
import '@ckeditor/ckeditor5-paragraph/dist/index.css';
import '@ckeditor/ckeditor5-table/dist/index.css';
import '@ckeditor/ckeditor5-widget/dist/index.css';
import './ckeditor5.scss';
import type {SchemaOptions} from '../Form/types';

type Props = {
    disabled: boolean,
    formats: Array<string>,
    locale?: IObservableValue<string> | null | undefined,
    onBlur?: () => void,
    onChange: (value?: string | null | undefined) => void,
    onFocus?: (event: { target: EventTarget }) => void,
    options?: SchemaOptions,
    value: string | null | undefined,
};

const isBreakMode = (options?: SchemaOptions) => options?.enter_mode?.value === 'br';

type Self = {
    containerRef: HTMLDivElement | null | undefined,
    editorInstance: any,
    getEditorData: () => string | undefined,
    props: Props,
    setContainerRef: (containerRef?: HTMLDivElement | null | undefined) => void,
};

/**
 * React component that renders a classic ck-editor.
 *
 * Implementation is based upon the official ck-editor component:
 * https://github.com/ckeditor/ckeditor5-react/blob/089e28eafa64baf273c5e3690b08c1f8ee5ebbe5/src/ckeditor.jsx
 */
const CKEditor5 = extendable(function CKEditor5(props: Props, self: Self) {
    return <div ref={self.setContainerRef}></div>;
}, {
    alwaysRenders: true,
    defaultProps: {
        disabled: false,
        formats: ['h2', 'h3', 'h4', 'h5', 'h6'],
        options: {},
        value: '',
    },
    methods: {
        componentDidUpdate() {
            const {editorInstance} = this;
            if (!editorInstance) {
                return;
            }

            const {disabled, options, value} = this.props;

            editorInstance.ui.element.classList[disabled ? 'add' : 'remove']('disabled');
            editorInstance[disabled ? 'enableReadOnlyMode' : 'disableReadOnlyMode']('disabled');

            const editorData = this.getEditorData();
            if (editorData !== value && !(value === '' && editorData === undefined)) {
                editorInstance.setData(value && isBreakMode(options) ? addPTags(value) : value);
            }
        },

        componentDidMount() {
            const {
                formats,
                locale,
            } = this.props;

            const uiLocale = userStore.systemLocale || 'en';
            const languageNames = new Intl.DisplayNames([uiLocale], {type: 'language'});

            const defaultConfig = {
                licenseKey: 'GPL',
                toolbar: [
                    'heading',
                    'bold',
                    'italic',
                    'underline',
                    'strikethrough',
                    'subscript',
                    'superscript',
                    'bulletedlist',
                    'numberedlist',
                    'externalLink',
                    'internalLink',
                    'alignment',
                    'textPartLanguage',
                    'insertTable',
                    'code',
                ],
                heading: {
                    options: [
                        {
                            model: 'paragraph' as const,
                            title: translate('sulu_admin.paragraph'),
                            class: 'ck-heading_paragraph',
                        },
                        ...[1, 2, 3, 4, 5, 6].filter((level) => formats.includes('h' + level)).map((level) => ({
                            model: `heading${level}` as 'heading1',
                            view: 'h' + level,
                            title: translate('sulu_admin.heading' + level),
                            class: 'ck-heading_heading' + level,
                        })),
                    ],
                },
                language: {
                    textPartLanguage: CKEditor5.contentLocales.map((languageCode) => ({
                        languageCode,
                        title: languageNames.of(languageCode) || languageCode,
                    })),
                },
                sulu: {
                    locale: locale && locale.get(),
                },
                table: {
                    contentToolbar: [
                        'tableColumn',
                        'tableRow',
                        'mergeTableCells',
                    ],
                },
                ui: {
                    poweredBy: {
                        position: 'inside' as const,
                        side: 'right' as const,
                        label: '',
                        verticalOffset: 2,
                        horizontalOffset: 3,
                    },
                },
            };

            ClassicEditor
                .create({
                    attachTo: this.containerRef ?? undefined,
                    plugins: [
                        Alignment,
                        Bold,
                        Essentials,
                        ExternalLinkPlugin,
                        Heading,
                        InternalLinkPlugin,
                        Italic,
                        List,
                        Paragraph,
                        Strikethrough,
                        Underline,
                        Subscript,
                        Superscript,
                        Code,
                        Table,
                        TableToolbar,
                        TextPartLanguage,
                        TextPartLanguageVisibility,
                        ...pluginRegistry.plugins,
                    ],
                    ...configRegistry.configs.reduce((previousConfig, config) => {
                        return {...previousConfig, ...config(previousConfig)};
                    }, defaultConfig),
                })
                .then((editor) => {
                    this.editorInstance = editor;
                    let value = this.props.value;
                    if (value && isBreakMode(this.props.options)) {
                        value = addPTags(value);
                    }
                    this.editorInstance.setData(value);

                    const {disabled, onBlur, onChange, onFocus} = this.props;
                    const {
                        model: {
                            document: modelDocument,
                        },
                        editing: {
                            view: {
                                document: viewDocument,
                            },
                        },
                    } = this.editorInstance;

                    if (disabled) {
                        this.editorInstance.enableReadOnlyMode('disabled');
                        this.editorInstance.ui.element.classList.add('disabled');
                    }

                    if (onBlur) {
                        viewDocument.on('blur', () => {
                            onBlur();
                        });
                    }

                    if (onFocus) {
                        viewDocument.on('focus', () => {
                            onFocus({
                                target: this.editorInstance.ui.element.querySelector('div[contenteditable="true"]'),
                            });
                        });
                    }

                    if (onChange) {
                        modelDocument.on('change', () => {
                            if (modelDocument.differ.getChanges().length > 0) {
                                onChange(this.getEditorData());
                            }
                        });
                    }
                })
                .catch((error) => {
                    log.error(error);
                });
        },

        componentWillUnmount() {
            if (this.editorInstance) {
                this.editorInstance.destroy().then(() => this.editorInstance = null);
            }
        },

        getEditorData() {
            const editorData = this.editorInstance.getData();
            if (editorData === '') {
                return undefined;
            }

            return isBreakMode(this.props.options) ? removePTags(editorData) : editorData;
        },
    },
    setup(self) {
        self.setContainerRef = (containerRef?: HTMLDivElement | null | undefined) => {
            self.containerRef = containerRef;
        };

        self.editorInstance = null;
    },
    statics: {
        contentLocales: [] as Array<string>,
    },
});

export default CKEditor5;
