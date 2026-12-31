import {addEntry, getEntry} from '../../services/registry';
import AbstractViewToolbarAction from '../toolbarActions/AbstractViewToolbarAction';

class ViewToolbarActionRegistry {
    toolbarActions: {[name: string]: typeof AbstractViewToolbarAction} = {};

    constructor() {
        this.clear();
    }

    clear() {
        this.toolbarActions = {};
    }

    add(name: string, item: typeof AbstractViewToolbarAction) {
        addEntry(this.toolbarActions, name, item, 'ToolbarAction');
    }

    get(name: string) {
        return getEntry(this.toolbarActions, name, 'toolbar item', '!');
    }
}

export default new ViewToolbarActionRegistry();
