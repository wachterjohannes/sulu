import React from 'react';
import log from 'loglevel';
import {extendable} from '../../../compat/extendable';
import TextAreaComponent from '../../../components/TextArea';
import {getIntegerSchemaOption} from './schemaOptions';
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
        schemaOptions,
        value,
    } = props;

    const maxCharacters = getIntegerSchemaOption(schemaOptions, 'max_characters');

    if (schemaOptions?.max_characters?.value !== undefined) {
        log.warn(
            'The "max_characters" schema option is deprecated since version 2.3 and will be removed. ' +
            'Use the "soft_max_length" option instead.'
        );
    }

    return (
        <TextAreaComponent
            disabled={!!disabled}
            id={dataPath}
            maxCharacters={getIntegerSchemaOption(schemaOptions, 'soft_max_length') ?? maxCharacters}
            onBlur={onFinish}
            onChange={onChange}
            onFocus={self.handleFocus}
            rows={getIntegerSchemaOption(schemaOptions, 'rows')}
            valid={!error}
            value={value}
        />
    );
}, {
    alwaysRenders: true,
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
