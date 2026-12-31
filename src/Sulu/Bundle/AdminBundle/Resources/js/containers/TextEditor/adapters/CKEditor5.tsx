import React from 'react';
import {isArrayLike} from 'mobx';
import {extendable} from '../../../compat/extendable';
import CKEditor5Component from '../../CKEditor5';
import type {TextEditorProps} from '../types';

export default extendable(function CKEditor5(props: TextEditorProps) {
    const {disabled, locale, onBlur, onChange, onFocus, options, value} = props;
    const formats: unknown = options && options.formats ? options.formats.value : [];

    if (!isArrayLike(formats)) {
        throw new Error('The passed "formats" must be an array of strings');
    }

    return (
        <CKEditor5Component
            disabled={disabled}
            formats={formats.length
                ? formats.map((format) => {
                    if (typeof format.name !== 'string') {
                        throw new Error('The name property of the passed "formats" must be strings!');
                    }

                    return format.name;
                })
                : undefined
            }
            locale={locale}
            onBlur={onBlur}
            onChange={onChange}
            onFocus={onFocus}
            options={options || {}}
            value={value}
        />
    );
}, {
    alwaysRenders: true,
});
