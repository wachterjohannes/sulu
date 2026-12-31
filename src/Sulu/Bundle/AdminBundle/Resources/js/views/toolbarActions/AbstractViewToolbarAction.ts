import Router from '../../services/Router';
import type {ToolbarItemConfig} from '../../containers/Toolbar/types';
import type {ReactNode} from 'react';

export default class AbstractViewToolbarAction {
    router: Router;
    options: {[key: string]: unknown};

    constructor(router: Router, options: {[key: string]: unknown} = {}) {
        this.router = router;
        this.options = options;
    }

    getNode(): ReactNode {
        return null;
    }

    getToolbarItemConfig(): ToolbarItemConfig<any> | null | undefined {
        throw new Error('The getToolbarItemConfig method must be implemented by the sub class!');
    }

    destroy() {

    }
}
