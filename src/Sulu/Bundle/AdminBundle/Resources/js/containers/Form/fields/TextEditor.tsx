import React from 'react';
import {observable} from 'mobx';
import {extendable} from '../../../compat/extendable';
import TextEditorContainer from '../../../containers/TextEditor';
import userStore from '../../../stores/userStore';
import type {FieldTypeProps} from '../types';

interface TextEditorSelf {
    handleFocus: (event: { target: EventTarget }) => void,
}

export default extendable(function TextEditor(props: FieldTypeProps<string | null | undefined>, self: TextEditorSelf) {
    const {disabled, formInspector, onChange, onFinish, schemaOptions, value} = props;

    const locale = formInspector.locale ? formInspector.locale : observable.box(userStore.contentLocale);

    return (
        <TextEditorContainer
            adapter="ckeditor5"
            disabled={!!disabled}
            locale={locale}
            onBlur={onFinish}
            onChange={onChange}
            onFocus={self.handleFocus}
            options={schemaOptions}
            value={value}
        />
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleFocus = (event: { target: EventTarget }) => {
            const {
                onFocus,
            } = self.props;

            if (onFocus) {
                onFocus(event.target);
            }
        };
    },
});
