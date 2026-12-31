import blockIdGenerator from './blockIdGenerator';
import createBlockIdBackfiller, {readBlockIdGeneratorOption} from './blockIdBackfill';

export type {BlockIdBackfiller} from './blockIdBackfill';

export {createBlockIdBackfiller, readBlockIdGeneratorOption};

export default blockIdGenerator;
