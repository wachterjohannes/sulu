import ResourceStore from '../../../stores/ResourceStore';
import ResourceFormStore from './ResourceFormStore';

class ResourceFormStoreFactory {
    createFromResourceStore(
        resourceStore: ResourceStore,
        formKey: string,
        options: Record<string, any> = {},
        metadataOptions?: Record<string, any> | null | undefined
    ) {
        return new ResourceFormStore(resourceStore, formKey, options, metadataOptions);
    }
}

export default new ResourceFormStoreFactory();
