import Requester from '../Requester';
import resourceRouteRegistry from './registries/resourceRouteRegistry';
import type {ListOptions} from './types';

export default class ResourceRequester {
    static get(resourceKey: string, parameters?: Record<string, any> | null | undefined) {
        return Requester.get(resourceRouteRegistry.getUrl('detail', resourceKey, {...parameters}));
    }

    static prefill(resourceKey: string, parameters?: Record<string, any> | null | undefined) {
        return Requester.get(resourceRouteRegistry.getUrl('prefill', resourceKey, {...parameters}));
    }

    static post(
        resourceKey: string,
        data?: Record<string, any> | null | undefined,
        parameters?: Record<string, any> | null | undefined
    ) {
        return Requester.post(resourceRouteRegistry.getUrl('detail', resourceKey, {...parameters}), data);
    }

    static put(
        resourceKey: string,
        data?: Record<string, any> | null | undefined,
        parameters?: Record<string, any> | null | undefined
    ) {
        return Requester.put(resourceRouteRegistry.getUrl('detail', resourceKey, {...parameters}), data);
    }

    static patch(resourceKey: string, data: Record<string, any>, parameters?: Record<string, any> | null | undefined) {
        return Requester.patch(resourceRouteRegistry.getUrl('detail', resourceKey, {...parameters}), data);
    }

    static patchList(resourceKey: string, data: Array<Record<string, any>>) {
        return Requester.patch(resourceRouteRegistry.getUrl('list', resourceKey), data);
    }

    static getList(resourceKey: string, options: ListOptions = {}) {
        return Requester.get(resourceRouteRegistry.getUrl('list', resourceKey, {...options, flat: true}));
    }

    static delete(resourceKey: string, parameters?: Record<string, any> | null | undefined) {
        return Requester.delete(resourceRouteRegistry.getUrl('detail', resourceKey, {...parameters}));
    }

    static deleteList(resourceKey: string, parameters: Record<string, any>){
        return Requester.delete(resourceRouteRegistry.getUrl('list', resourceKey, parameters));
    }
}
