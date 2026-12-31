import React from 'react';
import {extendable} from '../../compat/extendable';
import textEditorRegistry from './registries/textEditorRegistry';
import {resolveTextEditorConfig} from './utils';
import type {TextEditorProps} from './types';

type Props = TextEditorProps & {
    adapter: string,
};

export default extendable(function TextEditor({adapter, ...textEditorProps}: Props) {
    const TextEditorAdapter = textEditorRegistry.get(adapter);

    return <TextEditorAdapter {...textEditorProps} config={resolveTextEditorConfig(textEditorProps.options)} />;
}, {
    alwaysRenders: true,
    defaultProps: {
        disabled: false,
    },
});
