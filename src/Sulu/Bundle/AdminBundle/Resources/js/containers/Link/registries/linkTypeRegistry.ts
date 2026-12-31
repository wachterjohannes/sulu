import {addEntry, getEntry} from '../../../services/registry';
import type {ComponentType} from 'react';
import type {
    LinkTypeOptions,
    LinkTypeOverlayProps,
} from '../types';

class linkTypeRegistry {
    overlays: {[key: string]: ComponentType<LinkTypeOverlayProps>};
    titles: {[key: string]: string};
    options: {[key: string]: LinkTypeOptions | null | undefined};

    constructor() {
        this.clear();
    }

    clear() {
        this.overlays = {};
        this.titles = {};
        this.options = {};
    }

    add(
        name: string,
        overlay: ComponentType<LinkTypeOverlayProps>,
        title: string,
        options?: LinkTypeOptions | null | undefined
    ) {
        addEntry(this.titles, name, title, 'link type');
        this.overlays[name] = overlay;
        this.options[name] = options;
    }

    getKeys(): Array<string> {
        return Object.keys(this.titles);
    }

    getOverlay(name: string): ComponentType<LinkTypeOverlayProps> {
        return getEntry(this.overlays, name, 'link type overlay');
    }

    getTitle(name: string): string {
        return getEntry(this.titles, name, 'link type title');
    }

    getOptions(name: string): LinkTypeOptions | null | undefined {
        return getEntry(this.options, name, 'option for a link type');
    }
}

export default new linkTypeRegistry();
