import React from 'react';
import log from 'loglevel';
import {extendable} from '../../../compat/extendable';
import InputComponent from '../../../components/Input';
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
        schemaOptions: {
            headline: {
                value: headline,
            } = {},
            autofocus: {
                value: autoFocus,
            } = {},
            max_characters: {
                value: maxCharacters,
            } = {},
            soft_max_length: {
                value: softMaxLength,
            } = {},
            max_segments: {
                value: maxSegments,
            } = {},
            segment_delimiter: {
                value: segmentDelimiter,
            } = {},
        } = {},
        value,
    } = props;

    if (headline !== undefined && typeof headline !== 'boolean') {
        throw new Error('The "headline" schema option must be a boolean!');
    }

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

    const evaluatedSoftMaxLength = softMaxLength || maxCharacters;

    if (maxSegments !== undefined && isNaN(Number(maxSegments))) {
        throw new Error('The "max_segments" schema option must be a number!');
    }

    if (segmentDelimiter !== undefined && typeof segmentDelimiter !== 'string') {
        throw new Error('The "segment_delimiter" schema option must be a string!');
    }

    return (
        <InputComponent
            autoFocus={!!autoFocus}
            disabled={!!disabled}
            headline={headline}
            id={dataPath}
            maxCharacters={
                evaluatedSoftMaxLength
                    ? parseInt(String(evaluatedSoftMaxLength))
                    : undefined
            }
            maxSegments={maxSegments ? parseInt(String(maxSegments)) : undefined}
            onBlur={self.handleBlur}
            onChange={onChange as (value: string | null | undefined) => void}
            onFocus={self.handleFocus}
            segmentDelimiter={segmentDelimiter}
            valid={!error}
            value={value}
        />
    );
}, {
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
