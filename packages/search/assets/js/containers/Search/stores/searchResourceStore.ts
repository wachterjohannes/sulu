import {ResourceRequester} from 'sulu-admin-bundle/services';
import type {SearchResource} from '../types';

class SearchResourceStore {
    searchResourcePromise: Promise<Record<string, any>> | null | undefined;

    clear() {
        this.searchResourcePromise = undefined;
    }

    sendRequest(): Promise<Record<string, any>> {
        if (!this.searchResourcePromise) {
            this.searchResourcePromise = ResourceRequester.getList('search_resources');
        }

        return this.searchResourcePromise;
    }

    loadSearchResources(): Promise<{[resourceKey: string]: SearchResource}> {
        return this.sendRequest().then((response: Record<string, any>) => {
            return response._embedded.search_resources;
        });
    }
}

export default new SearchResourceStore();
