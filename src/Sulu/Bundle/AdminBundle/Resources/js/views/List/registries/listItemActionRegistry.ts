import {addEntry, getEntry} from '../../../services/registry';
import AbstractListItemAction from '../itemActions/AbstractListItemAction';

class ListItemActionRegistry {
    listItemActions: {[name: string]: typeof AbstractListItemAction} = {};

    constructor() {
        this.clear();
    }

    clear() {
        this.listItemActions = {};
    }

    add(name: string, item: typeof AbstractListItemAction) {
        addEntry(this.listItemActions, name, item, 'ItemAction');
    }

    get(name: string) {
        return getEntry(this.listItemActions, name, 'ItemAction', '!');
    }
}

export default new ListItemActionRegistry();
