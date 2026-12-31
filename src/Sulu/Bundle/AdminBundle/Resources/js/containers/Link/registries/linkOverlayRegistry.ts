import type {ComponentType} from 'react';
import type {
    LinkTypeOverlayProps,
} from '../types';

class linkOverlayRegistry {
    overlays: {[key: string]: ComponentType<LinkTypeOverlayProps>};

    constructor() {
        this.clear();
    }

    clear() {
        this.overlays = {};
    }

    setDefaultOverlay(overlay: ComponentType<LinkTypeOverlayProps>) {
        this.overlays['default'] = overlay;
    }

    add(
        type: string,
        overlay: ComponentType<LinkTypeOverlayProps>
    ) {
        this.overlays[type] = overlay;
    }

    getOverlay(type: string): ComponentType<LinkTypeOverlayProps> {
        const overlay = this.overlays[type] || this.overlays.default;

        if (!overlay) {
            throw new Error(
                'There is no overlay for an link type with the key "' + type +
                '" registered and no default overlay is set.' +
                '\n\nRegistered keys: ' + Object.keys(this.overlays).sort().join(', ')
            );
        }

        return overlay;
    }
}

export default new linkOverlayRegistry();
