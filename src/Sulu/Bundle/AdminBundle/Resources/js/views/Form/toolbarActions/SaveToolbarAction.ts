import jexl from 'jexl';
import {assertOptionType, getOption} from '../../../services/optionValidator';
import {translate} from '../../../utils/Translator';
import AbstractFormToolbarAction from './AbstractFormToolbarAction';

export default class SaveToolbarAction extends AbstractFormToolbarAction {
    getToolbarItemConfig() {
        const {
            visible_condition: visibleCondition,
            options: submitOptions,
        } = this.options;

        const {dirty, saving} = this.resourceFormStore;

        const label = getOption(this.options, 'label', 'string') ?? 'sulu_admin.save';
        assertOptionType('options', submitOptions || undefined, 'object');

        const visibleConditionFulfilled = !visibleCondition || jexl.evalSync(visibleCondition, this.conditionData);

        if (visibleConditionFulfilled) {
            return {
                disabled: !dirty,
                icon: 'su-save',
                label: translate(label),
                loading: saving,
                onClick: () => {
                    this.form.submit((submitOptions as any));
                },
                type: 'button' as const,
            };
        }
    }
}
