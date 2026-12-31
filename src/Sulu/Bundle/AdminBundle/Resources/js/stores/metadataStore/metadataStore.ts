import symfonyRouting from 'fos-jsrouting/router';
import {buildQueryString} from '../../utils/Request';
import {Requester} from '../../services';

const defaultOptions = {
    credentials: 'same-origin' as const,
    headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    },
};

class MetadataStore {
    metadataPromises: {[key: string]: {[key: string]: Promise<Record<string, any>> | null | undefined}} = {};

    loadMetadata(type: string, key: string, metadataOptions: Record<string, any> = {}): Promise<Record<string, any>> {
        const parameters = {
            type,
            key,
            ...metadataOptions,
        };

        if (!this.metadataPromises[type]) {
            this.metadataPromises[type] = {};
        }
        const keyWithOptions = key + buildQueryString(metadataOptions);

        if (!this.metadataPromises[type][keyWithOptions]) {
            const url = symfonyRouting.generate('sulu_admin.metadata', parameters);
            const response = Requester.fetch(url, defaultOptions).then((response) => {
                if (!response.ok) {
                    this.metadataPromises[type][keyWithOptions] = undefined;
                    return Promise.reject(response);
                }

                const cacheControl = response.headers.get('cache-control');
                if (cacheControl && cacheControl.includes('no-store')) {
                    this.metadataPromises[type][keyWithOptions] = undefined;
                }

                return response.json();
            });

            this.metadataPromises[type][keyWithOptions] = response;

            return response;
        }

        return this.metadataPromises[type][keyWithOptions];
    }
}

export default new MetadataStore();
