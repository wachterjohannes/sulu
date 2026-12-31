import {addEntry, getEntry} from '../../../services/registry';
import type {ComponentType} from 'react';
import type {TextEditorProps} from '../types';

class TextEditorRegistry {
    textEditors: {[key: string]: ComponentType<TextEditorProps>};

    constructor() {
        this.clear();
    }

    clear() {
        this.textEditors = {};
    }

    has(name: string) {
        return name in this.textEditors;
    }

    add(name: string, textEditor: ComponentType<TextEditorProps>) {
        addEntry(this.textEditors, name, textEditor, 'TextEditor');
    }

    get(name: string) {
        return getEntry(this.textEditors, name, 'TextEditor');
    }
}

export default new TextEditorRegistry();
