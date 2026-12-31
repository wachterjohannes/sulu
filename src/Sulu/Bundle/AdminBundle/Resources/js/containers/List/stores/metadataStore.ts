import metadataStore from '../../../stores/metadataStore';
import type {Schema} from '../types';

const LIST_TYPE = 'list';

class MetadataStore {
    getSchema(listKey: string, metadataOptions?: Record<string, any> | null | undefined): Promise<Schema> {
        return metadataStore.loadMetadata(LIST_TYPE, listKey, metadataOptions as Record<string, any> | undefined);
    }
}

export default new MetadataStore();
