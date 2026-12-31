import {addEntry, getEntry} from '../../../services/registry';
import AbstractListToolbarAction from '../toolbarActions/AbstractListToolbarAction';

class ListToolbarActionRegistry {
    toolbarActions: {[name: string]: typeof AbstractListToolbarAction} = {};

    constructor() {
        this.clear();
    }

    clear() {
        this.toolbarActions = {};
    }

    add(name: string, item: typeof AbstractListToolbarAction) {
        addEntry(this.toolbarActions, name, item, 'ToolbarAction');
    }

    get(name: string) {
        return getEntry(this.toolbarActions, name, 'toolbar item', '!');
    }
}

export default new ListToolbarActionRegistry();
