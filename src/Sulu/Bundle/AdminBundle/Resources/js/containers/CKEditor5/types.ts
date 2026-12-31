import type {TextEditorConfig} from '../TextEditor/types';

export type AttributeMap = {
    [key: string]: string,
};

export type Config = (options: Record<string, any>, textEditorConfig: TextEditorConfig) => Record<string, any>;
