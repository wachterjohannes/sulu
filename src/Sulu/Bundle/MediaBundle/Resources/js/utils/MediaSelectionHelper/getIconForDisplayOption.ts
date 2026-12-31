import displayOptions from './displayOptions';
import type {DisplayOption} from '../../types';

export default function getIconForDisplayOption(value?: DisplayOption | null | undefined) {
    return value && displayOptions[value]?.icon || 'su-display-default';
}
