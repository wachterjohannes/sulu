import jexl from 'jexl';
import {translate} from '../../../utils';
import AbstractListToolbarAction from './AbstractListToolbarAction';
import type {ToolbarItemConfig} from '../../../containers/Toolbar/types';

export default class DeleteToolbarAction extends AbstractListToolbarAction {
    getToolbarItemConfig(): ToolbarItemConfig<any> {
        const {
            disabled_condition: disabledCondition,
        } = this.options;

        const disabledConditionFulfilled = !!disabledCondition && this.listStore.selections.some(
            (item) => jexl.evalSync(disabledCondition, item)
        );

        return {
            disabled: disabledConditionFulfilled || this.listStore.selectionIds.length === 0,
            icon: 'su-trash-alt',
            label: translate('sulu_admin.delete'),
            loading: this.listStore.deletingSelection,
            onClick: this.handleClick,
            type: 'button',
        };
    }

    handleClick = () => {
        const {allow_conflict_deletion: allowConflictDeletion = true} = this.options;

        if (allowConflictDeletion !== undefined && typeof allowConflictDeletion !== 'boolean') {
            throw new Error('The "allow_conflict_deletion" option must have a boolean value!');
        }

        this.list.requestSelectionDelete(allowConflictDeletion);
    };
}
