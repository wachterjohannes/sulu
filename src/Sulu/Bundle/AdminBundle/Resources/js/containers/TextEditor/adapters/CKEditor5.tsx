import React from 'react';
import {extendable} from '../../../compat/extendable';
import CKEditor5Component from '../../CKEditor5';
import type {TextEditorAdapterProps} from '../types';

export default extendable(function CKEditor5(props: TextEditorAdapterProps) {
    const {config, disabled, locale, onBlur, onChange, onFocus, value} = props;

    return (
        <CKEditor5Component
            config={config}
            disabled={disabled}
            locale={locale}
            onBlur={onBlur}
            onChange={onChange}
            onFocus={onFocus}
            value={value}
        />
    );
}, {
    alwaysRenders: true,
});
