import {addEntry, getEntry} from '../../../services/registry';
import type {ComponentType} from 'react';

class SidebarRegistry {
    sidebars: {[key: string]: ComponentType<any>};
    disabledSidebars: Array<string> = [];

    constructor() {
        this.clear();
    }

    clear() {
        this.sidebars = {};
    }

    has(name: string) {
        return !!this.sidebars[name];
    }

    add(name: string, sidebar: ComponentType<any>) {
        addEntry(this.sidebars, name, sidebar, 'sidebar component');
    }

    get(name: string): ComponentType<any> {
        return getEntry(this.sidebars, name, 'sidebar component');
    }

    disable(name: string): void {
        this.disabledSidebars.push(name);
    }

    isDisabled(name: string): boolean {
        return this.disabledSidebars.indexOf(name) > -1;
    }
}

export default new SidebarRegistry();
