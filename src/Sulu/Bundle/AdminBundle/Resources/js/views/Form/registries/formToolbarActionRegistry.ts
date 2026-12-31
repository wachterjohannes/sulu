import {addEntry, getEntry} from '../../../services/registry';
import AbstractFormToolbarAction from '../toolbarActions/AbstractFormToolbarAction';

class FormToolbarActionRegistry {
    toolbarActions: {[name: string]: typeof AbstractFormToolbarAction} = {};

    constructor() {
        this.clear();
    }

    clear() {
        this.toolbarActions = {};
    }

    add(name: string, item: typeof AbstractFormToolbarAction) {
        addEntry(this.toolbarActions, name, item, 'ToolbarAction');
    }

    get(name: string) {
        return getEntry(this.toolbarActions, name, 'toolbar item', '!');
    }
}

export default new FormToolbarActionRegistry();
