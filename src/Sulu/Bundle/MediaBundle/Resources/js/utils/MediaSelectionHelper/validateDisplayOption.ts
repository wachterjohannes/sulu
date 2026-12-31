import displayOptions from './displayOptions';
import type {DisplayOption} from '../../types';

export default function validateDisplayOption(name?: string | null | undefined | number): name is DisplayOption {
    return typeof name === 'string' && Object.keys(displayOptions).includes(name);
}
