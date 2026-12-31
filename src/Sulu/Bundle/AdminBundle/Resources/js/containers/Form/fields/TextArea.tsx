import React from 'react';
import log from 'loglevel';
import {extendable} from '../../../compat/extendable';
import TextAreaComponent from '../../../components/TextArea';
import type {FieldTypeProps} from '../types';

interface TextAreaSelf {
    handleFocus: (event: {target: EventTarget | null}) => void,
}

export default extendable(function TextArea(props: FieldTypeProps<string | null | undefined>, self: TextAreaSelf) {
    const {
        dataPath,
        error,
        onChange,
        onFinish,
        disabled,
        schemaOptions: {
            max_characters: {
                value: maxCharacters,
            } = {},
            soft_max_length: {
                value: softMaxLength,
            } = {},
            rows: {
                value: rows,
            } = {},
        } = {},
        value,
    } = props;

    if (maxCharacters !== undefined) {
        log.warn(
            'The "max_characters" schema option is deprecated since version 2.3 and will be removed. ' +
            'Use the "soft_max_length" option instead.'
        );
    }

    if (maxCharacters !== undefined && isNaN(Number(maxCharacters))) {
        throw new Error('The "max_characters" schema option must be a number!');
    }

    if (softMaxLength !== undefined && isNaN(Number(softMaxLength))) {
        throw new Error('The "soft_max_length" schema option must be a number!');
    }

    if (rows !== undefined && isNaN(Number(rows))) {
        throw new Error('The "rows" schema option must be a number!');
    }

    const evaluatedSoftMaxLength = softMaxLength || maxCharacters;

    return (
        <TextAreaComponent
            disabled={!!disabled}
            id={dataPath}
            maxCharacters={evaluatedSoftMaxLength ? parseInt(String(evaluatedSoftMaxLength)) : undefined}
            onBlur={onFinish}
            onChange={onChange}
            onFocus={self.handleFocus}
            rows={rows ? parseInt(String(rows)) : undefined}
            valid={!error}
            value={value}
        />
    );
}, {
    setup(self) {
        self.handleFocus = (event: {target: EventTarget | null}) => {
            const {
                onFocus,
            } = self.props;

            if (onFocus) {
                onFocus(event.target as EventTarget);
            }
        };
    },
});
