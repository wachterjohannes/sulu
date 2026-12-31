import React from 'react';
import log from 'loglevel';
import {ClassicEditor} from '@ckeditor/ckeditor5-editor-classic';
import {Essentials} from '@ckeditor/ckeditor5-essentials';
import {Paragraph} from '@ckeditor/ckeditor5-paragraph';
import {extendable} from '../../compat/extendable';
import {addPTags, removePTags} from './utils';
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
import type {Config} from './types';
import type {TextEditorConfig} from '../TextEditor/types';

type Props = {
    config: TextEditorConfig,
    disabled: boolean,
    locale?: IObservableValue<string> | null | undefined,
    onBlur?: () => void,
    onChange: (value?: string | null | undefined) => void,
    onFocus?: (event: { target: EventTarget }) => void,
    value: string | null | undefined,
};

type Self = {
    containerRef: HTMLDivElement | null | undefined,
    editorInstance: any,
    readonly enabledKeys: Array<string>,
    getEditorData: () => string | undefined,
    props: Props,
    setContainerRef: (containerRef?: HTMLDivElement | null | undefined) => void,
    warnAboutUnclaimedKeys(enabledKeys: Array<string>): void,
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
        value: '',
    },
    methods: {
        componentDidUpdate() {
            const {editorInstance} = this;
            if (!editorInstance) {
                return;
            }

            const {config: {enterMode}, disabled, value} = this.props;

            editorInstance.ui.element.classList[disabled ? 'add' : 'remove']('disabled');
            editorInstance[disabled ? 'enableReadOnlyMode' : 'disableReadOnlyMode']('disabled');

            const editorData = this.getEditorData();
            if (editorData !== value && !(value === '' && editorData === undefined)) {
                editorInstance.setData(value && enterMode === 'br' ? addPTags(value) : value);
            }
        },

        componentDidMount() {
            const {config, locale} = this.props;
            const enabledKeys = this.enabledKeys;

            this.warnAboutUnclaimedKeys(enabledKeys);

            const defaultConfig = {
                licenseKey: 'GPL',
                toolbar: [],
                sulu: {
                    locale: locale && locale.get(),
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
                        Essentials,
                        Paragraph,
                        ...pluginRegistry.getPlugins(enabledKeys),
                    ],
                    ...configRegistry.getConfigs(enabledKeys).reduce<ReturnType<Config>>(
                        (previousConfig, editorConfig) => {
                            return {...previousConfig, ...editorConfig(previousConfig, config)};
                        },
                        defaultConfig
                    ),
                })
                .then((editor) => {
                    this.editorInstance = editor;
                    let value = this.props.value;
                    if (value && config.enterMode === 'br') {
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

        get enabledKeys(): Array<string> {
            const {config: {attributes, tags}} = this.props;

            return [...tags, ...attributes];
        },

        warnAboutUnclaimedKeys(enabledKeys: Array<string>) {
            const claimedKeys = [...pluginRegistry.keys, ...configRegistry.keys];
            const unclaimedKeys = enabledKeys.filter((key) => !claimedKeys.includes(key));

            if (unclaimedKeys.length > 0) {
                log.warn(
                    'The text editor config enables the following tags or attributes, but no plugin or config is ' +
                    'registered for them: ' + unclaimedKeys.sort().join(', ')
                );
            }
        },

        getEditorData() {
            const editorData = this.editorInstance.getData();
            if (editorData === '') {
                return undefined;
            }

            return this.props.config.enterMode === 'br' ? removePTags(editorData) : editorData;
        },
    },
    setup(self) {
        self.setContainerRef = (containerRef?: HTMLDivElement | null | undefined) => {
            self.containerRef = containerRef;
        };

        self.editorInstance = null;
    },
});

export default CKEditor5;
