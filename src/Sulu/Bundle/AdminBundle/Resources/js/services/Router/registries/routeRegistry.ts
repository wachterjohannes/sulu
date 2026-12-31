import {addEntry, getEntry} from '../../registry';
import Route from '../Route';
import type {RouteConfig, RouteMap} from '../types';

class RouteRegistry {
    routes: RouteMap;

    constructor() {
        this.clear();
    }

    clear() {
        this.routes = {};
    }

    addCollection(routeConfigs: Array<RouteConfig>) {
        routeConfigs.forEach((routeConfig) => {
            addEntry(this.routes, routeConfig.name, new Route(routeConfig), 'route');
        });

        routeConfigs.forEach((routeConfig) => {
            const routeParent = routeConfig.parent;
            if (!routeParent) {
                return;
            }

            this.routes[routeConfig.name].parent = this.routes[routeParent];
            this.routes[routeParent].children.push(this.routes[routeConfig.name]);
        });
    }

    get(name: string): Route {
        return getEntry(this.routes, name, 'route');
    }

    has(name: string): boolean {
        return name in this.routes;
    }

    getAll(): RouteMap {
        return this.routes;
    }
}

export default new RouteRegistry();
