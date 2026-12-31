import idnEmailValidator from './idnEmailValidator';
import type {FormatValidator} from 'ajv/dist/types';

const formats: {[key: string]: FormatValidator<string>} = {
    'idn-email': idnEmailValidator,
};

export default formats;
