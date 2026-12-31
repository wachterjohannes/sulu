import validateEmail from '../../Email/validateEmail';
import type {FormatValidator} from 'ajv/dist/types';

const idnEmailValidator: FormatValidator<string> = (data: string): boolean => {
    return validateEmail(data);
};

export default idnEmailValidator;
