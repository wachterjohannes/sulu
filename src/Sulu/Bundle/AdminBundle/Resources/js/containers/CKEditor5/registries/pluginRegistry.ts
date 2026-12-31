import {normalizeKeys} from '../utils';
import type {PluginConstructor} from '@ckeditor/ckeditor5-core';

type RegisteredPlugin = {
    keys: Array<string> | undefined,
    plugin: PluginConstructor<any>,
};

class PluginRegistry {
    registeredPlugins: Array<RegisteredPlugin>;

    constructor() {
        this.clear();
    }

    clear() {
        this.registeredPlugins = [];
    }

    /**
     * A plugin registered without a key is added to every text editor config.
     */
    add(plugin: PluginConstructor<any>, keys: string | Array<string> | null | undefined = undefined) {
        this.registeredPlugins.push({keys: normalizeKeys(keys), plugin});
    }

    get keys(): Array<string> {
        return this.registeredPlugins.reduce<Array<string>>((keys, registeredPlugin) => {
            return registeredPlugin.keys ? [...keys, ...registeredPlugin.keys] : keys;
        }, []);
    }

    getPlugins(enabledKeys: Array<string>): Array<PluginConstructor<any>> {
        const plugins = this.registeredPlugins
            .filter(({keys}) => !keys || keys.some((key) => enabledKeys.includes(key)))
            .map(({plugin}) => plugin);

        return [...new Set(plugins)];
    }
}

export default new PluginRegistry();
