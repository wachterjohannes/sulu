import React from 'react';
import {extendable} from '../../compat/extendable';
import {TextEditor} from '../../containers';
import translatorStyles from './translator.scss';
import type {ReactNode} from 'react';

type Props = {
    onChange?: (text: string) => void,
    text: string,
    type: 'text_line' | 'text_area' | 'text_editor',
};

type Self = {
    handleChange: (value?: string | null | undefined) => void,
    handleTextAreChange: (event: React.SyntheticEvent<HTMLTextAreaElement>) => void,
    props: Props,
    renderEditor: () => ReactNode,
    renderTextarea: () => ReactNode,
};

/**
 * @internal
 */
export default extendable(function Input(props: Props, self: Self) {
    const {
        type,
    } = props;

    if (type === 'text_editor') {
        return self.renderEditor();
    }

    return self.renderTextarea();
}, {
    alwaysRenders: true,
    methods: {
        renderEditor() {
            const {
                text,
                onChange,
            } = this.props;

            return (
                <div className={translatorStyles.input + ' ' + translatorStyles.texteditor}>
                    <TextEditor
                        adapter="ckeditor5"
                        disabled={onChange === undefined}
                        locale={undefined}
                        onChange={this.handleChange}
                        value={text}
                    />
                </div>
            );
        },

        renderTextarea() {
            const {
                text,
            } = this.props;

            return (
                <textarea
                    className={translatorStyles.input + ' ' + translatorStyles.textarea}
                    onChange={this.handleTextAreChange}
                    value={text}
                />
            );
        },
    },
    setup(self) {
        self.handleChange = (value?: string | null | undefined) => {
            const {
                onChange,
            } = self.props;

            if (onChange) {
                onChange(value || '');
            }
        };

        self.handleTextAreChange = (event: React.SyntheticEvent<HTMLTextAreaElement>) => {
            self.handleChange(event.currentTarget.value);
        };
    },
});
