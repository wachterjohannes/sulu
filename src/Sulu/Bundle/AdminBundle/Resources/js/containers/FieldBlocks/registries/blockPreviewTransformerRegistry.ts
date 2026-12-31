import {computed, observable} from 'mobx';
import {addEntry, getEntry} from '../../../services/registry';
import type {BlockPreviewTransformer, BlockPreviewTransformerMap} from '../types';

class BlockPreviewTransformerRegistry {
    @observable blockPreviewTransformers: BlockPreviewTransformerMap;
    @observable priority: {[key: string]: number};

    constructor() {
        this.clear();
    }

    clear() {
        this.blockPreviewTransformers = {};
        this.priority = {};
    }

    has(name: string) {
        return !!this.blockPreviewTransformers[name];
    }

    add(name: string, blockPreviewTransformer: BlockPreviewTransformer, priority: number = 0) {
        addEntry(this.blockPreviewTransformers, name, blockPreviewTransformer, 'BlockPreviewTransformer');
        this.priority[name] = priority;
    }

    get(name: string): BlockPreviewTransformer {
        return getEntry(this.blockPreviewTransformers, name, 'BlockPreviewTransformer');
    }

    @computed get blockPreviewTransformerKeysByPriority(): Array<string> {
        return Object.keys(this.priority)
            .sort((blockPreviewTransformerKey1, blockPreviewTransformerKey2) => {
                return this.priority[blockPreviewTransformerKey2] - this.priority[blockPreviewTransformerKey1];
            });
    }
}

export default new BlockPreviewTransformerRegistry();
