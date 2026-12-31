import {computed} from 'mobx';
import {getAttributeNames, pathToRegexp} from './pathToRegexp';
import type {AttributeMap, RouteConfig} from './types';

export default class Route {
    attributeDefaults: AttributeMap = {};
    children: Array<Route> = [];
    name: string;
    options: Record<string, any> = {};
    parent: Route | null | undefined = undefined;
    path: string;
    rerenderAttributes: Array<string> = [];
    type: string;

    constructor(config: RouteConfig) {
        this.path = config.path;
        this.name = config.name;
        this.type = config.type;

        if (config.attributeDefaults){
            this.attributeDefaults = config.attributeDefaults;
        }

        if (config.options) {
            this.options = config.options;
        }

        if (config.rerenderAttributes) {
            this.rerenderAttributes = config.rerenderAttributes;
        }
    }

    @computed get availableAttributes(): Array<string> {
        return getAttributeNames(this.path);
    }

    @computed get regexp(): RegExp {
        return pathToRegexp(this.path);
    }
}
