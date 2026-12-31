import React from 'react';
import log from 'loglevel';
import {extendable} from '../../../compat/extendable';
import InputComponent from '../../../components/Input';
import {getIntegerSchemaOption, getSchemaOption} from './schemaOptions';
import type {FieldTypeProps} from '../../../types';
import type {FocusEvent} from 'react';

interface InputSelf {
    handleBlur: () => void,
    handleFocus: (event: FocusEvent<HTMLInputElement>) => void,
}

export default extendable(function Input(props: FieldTypeProps<string | null | undefined>, self: InputSelf) {
    const {
        dataPath,
        error,
        disabled,
        onChange,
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
        <InputComponent
            autoFocus={!!schemaOptions?.autofocus?.value}
            disabled={!!disabled}
            headline={getSchemaOption(schemaOptions, 'headline', 'boolean')}
            id={dataPath}
            maxCharacters={getIntegerSchemaOption(schemaOptions, 'soft_max_length') ?? maxCharacters}
            maxSegments={getIntegerSchemaOption(schemaOptions, 'max_segments')}
            onBlur={self.handleBlur}
            onChange={onChange as (value: string | null | undefined) => void}
            onFocus={self.handleFocus}
            segmentDelimiter={getSchemaOption(schemaOptions, 'segment_delimiter', 'string')}
            valid={!error}
            value={value}
        />
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleBlur = () => {
            self.props.onFinish();
        };

        self.handleFocus = (event: FocusEvent<HTMLInputElement>) => {
            const {
                onFocus,
            } = self.props;

            if (onFocus) {
                onFocus(event.target);
            }
        };
    },
});
