import type {IObservableValue} from 'mobx';
import type {SchemaOptions} from '../Form/types';

export type EnterMode = 'p' | 'br';

/**
 * Must not contain anything specific to a concrete text editor implementation, so that the same config can drive a
 * different editor later.
 */
export type TextEditorConfig = {
    attributes: Array<string>,
    enterMode: EnterMode,
    tags: Array<string>,
};

export type TextEditorProps = {
    disabled: boolean,
    locale: IObservableValue<string> | null | undefined,
    onBlur?: () => void,
    onChange: (value?: string | null | undefined) => void,
    onFocus?: (event: {target: EventTarget}) => void,
    options?: SchemaOptions | null | undefined,
    value: string | null | undefined,
};

export type TextEditorAdapterProps = TextEditorProps & {
    config: TextEditorConfig,
};
