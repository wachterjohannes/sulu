import React from 'react';
import {extendable} from '../../compat/extendable';
import textEditorRegistry from './registries/textEditorRegistry';
import type {TextEditorProps} from './types';

type Props = TextEditorProps & {
    adapter: string,
};

export default extendable(function TextEditor({adapter, ...textEditorProps}: Props) {
    const TextEditorAdapter = textEditorRegistry.get(adapter);

    return <TextEditorAdapter {...textEditorProps} />;
}, {
    alwaysRenders: true,
    defaultProps: {
        disabled: false,
    },
});
