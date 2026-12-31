import {translate} from 'sulu-admin-bundle/utils';
import displayOptions from './displayOptions';
import type {DisplayOption} from '../../types';

export default function getTranslationForDisplayOption(value?: DisplayOption | null | undefined) {
    return value && displayOptions[value] ? translate(displayOptions[value].title) : '';
}
