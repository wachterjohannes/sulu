import type {DisplayOption} from '../../types';

export default function validateDisplayOption(name?: string | null | undefined | number): name is DisplayOption {
    return name === 'leftTop'
        || name === 'top'
        || name === 'rightTop'
        || name === 'left'
        || name === 'middle'
        || name === 'right'
        || name === 'leftBottom'
        || name === 'bottom'
        || name === 'rightBottom';
}
