import jexl from 'jexl';
import log from 'loglevel';
import {replaceDeprecatedOption} from '../../../services/optionValidator';
import {translate} from '../../../utils/Translator';
import {ResourceFormStore} from '../../../containers/Form';
import ResourceStore from '../../../stores/ResourceStore';
import Router from '../../../services/Router';
import AbstractFormToolbarAction from './AbstractFormToolbarAction';
import type {FormView} from '../Form';
import type {DropdownOption} from '../../../components/Toolbar/types';

export default class SaveWithPublishingToolbarAction extends AbstractFormToolbarAction {
    // @deprecated
    constructor(
        resourceFormStore: ResourceFormStore,
        form: FormView,
        router: Router,
        locales: Array<string> | null | undefined,
        options: {[key: string]: unknown},
        parentResourceStore: ResourceStore
    ) {
        log.warn(
            'The "SaveWithPublishingToolbarAction" is deprecated since 2.3 and will be removed. ' +
            'Use a "DropdownToolbarAction" with a "SaveToolbarAction" and "PublishToolbarAction" instead.'
        );

        replaceDeprecatedOption(options, 'publish_display_condition', 'publish_visible_condition');
        replaceDeprecatedOption(options, 'save_display_condition', 'save_visible_condition');

        super(resourceFormStore, form, router, locales, options, parentResourceStore);
    }

    getToolbarItemConfig() {
        const {
            publish_visible_condition: publishVisibleCondition,
            save_visible_condition: saveVisibleCondition,
        } = this.options;

        const {dirty, data, saving} = this.resourceFormStore;

        const publishVisibleConditionFulfilled = !publishVisibleCondition
            || jexl.evalSync(publishVisibleCondition, this.conditionData);

        const saveVisibleConditionFulfilled = !saveVisibleCondition
            || jexl.evalSync(saveVisibleCondition, this.conditionData);

        const options: Array<DropdownOption> = [];

        if (saveVisibleConditionFulfilled) {
            options.push({
                label: translate('sulu_admin.save_draft'),
                disabled: !dirty,
                onClick: () => {
                    this.form.submit({action: 'draft'});
                },
            });
        }

        if (saveVisibleConditionFulfilled && publishVisibleConditionFulfilled) {
            options.push({
                label: translate('sulu_admin.save_publish'),
                disabled: !dirty,
                onClick: () => {
                    this.form.submit({action: 'publish'});
                },
            });
        }

        if (publishVisibleConditionFulfilled) {
            options.push({
                label: translate('sulu_admin.publish'),
                // TODO do not hardcode "publishedState" but use metadata instead
                disabled: dirty || data.publishedState === undefined || !!data.publishedState,
                onClick: () => {
                    this.form.submit({action: 'publish'});
                },
            });
        }

        if (options.length === 0) {
            return;
        }

        return {
            type: 'dropdown' as const,
            label: translate('sulu_admin.save'),
            icon: 'su-save',
            loading: saving,
            options,
        };
    }
}
