import {addEntry, getEntry} from '../../../services/registry';
import type {View, ViewConfig} from '../types';

class ViewRegistry {
    views: {[key: string]: View};
    viewConfigs: {[key: string]: ViewConfig};

    constructor() {
        this.clear();
    }

    clear() {
        this.views = {};
        this.viewConfigs = {};
    }

    add(name: string, view: View, viewConfig?: ViewConfig) {
        addEntry(this.views, name, view, 'view');
        this.viewConfigs[name] = viewConfig ? viewConfig : {};
    }

    get(name: string): View {
        return getEntry(this.views, name, 'view');
    }

    getConfig(name: string): ViewConfig {
        return getEntry(this.viewConfigs, name, 'view config');
    }
}

export default new ViewRegistry();
