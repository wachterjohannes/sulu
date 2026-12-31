import type {PluginConstructor} from '@ckeditor/ckeditor5-core';

class PluginRegistry {
    plugins: Array<PluginConstructor<any>>;

    constructor() {
        this.clear();
    }

    clear() {
        this.plugins = [];
    }

    add(plugin: PluginConstructor<any>) {
        this.plugins.push(plugin);
    }
}

export default new PluginRegistry();
