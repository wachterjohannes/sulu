import React from 'react';
import {htmlToText} from '../../../utils/Html';
import type {ReactNode} from 'react';
import type {BlockPreviewTransformer} from '../types';

const MAX_LENGTH = 50;

export default class StripHtmlBlockPreviewTransformer implements BlockPreviewTransformer {
    transform(value?: any): ReactNode {
        if (typeof value !== 'string') {
            return null;
        }

        const text = htmlToText(value, {isPlain: true});

        return (
            <p>
                {text.length > MAX_LENGTH ? text.substring(0, MAX_LENGTH) + '...' : text}
            </p>
        );
    }
}
