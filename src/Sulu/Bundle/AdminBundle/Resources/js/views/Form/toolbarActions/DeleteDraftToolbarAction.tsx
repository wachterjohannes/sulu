import React from 'react';
import {action, observable} from 'mobx';
import jexl from 'jexl';
import assertSet from '../../../services/assertSet';
import {replaceDeprecatedOption} from '../../../services/optionValidator';
import Dialog from '../../../components/Dialog';
import ResourceRequester from '../../../services/ResourceRequester';
import {translate} from '../../../utils/Translator';
import {ResourceFormStore} from '../../../containers/Form';
import Router from '../../../services/Router';
import ResourceStore from '../../../stores/ResourceStore';
import AbstractFormToolbarAction from './AbstractFormToolbarAction';
import type {FormView} from '../Form';

export default class DeleteDraftToolbarAction extends AbstractFormToolbarAction {
    @observable showDeleteDraftDialog = false;
    @observable deletingDraft = false;

    constructor(
        resourceFormStore: ResourceFormStore,
        form: FormView,
        router: Router,
        locales: Array<string> | null | undefined,
        options: {[key: string]: unknown},
        parentResourceStore: ResourceStore
    ) {
        replaceDeprecatedOption(options, 'display_condition', 'visible_condition');

        super(resourceFormStore, form, router, locales, options, parentResourceStore);
    }

    getNode() {
        const {
            options: {
                warning_text: warningText = 'sulu_page.delete_draft_warning_text',
            },
            resourceFormStore: {
                id,
            },
        } = this;

        if (!id) {
            return null;
        }

        if (typeof warningText !== 'string') {
            throw new Error('The "warning_text" option must be a string!');
        }

        return (
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmLoading={this.deletingDraft}
                confirmText={translate('sulu_admin.ok')}
                key="sulu_admin.delete_draft"
                onCancel={this.handleDeleteDraftDialogClose}
                onConfirm={this.handleDeleteDraftDialogConfirm}
                open={this.showDeleteDraftDialog}
                title={translate('sulu_page.delete_draft_warning_title')}
            >
                {translate(warningText)}
            </Dialog>
        );
    }

    getToolbarItemConfig() {
        const {
            visible_condition: visibleCondition,
        } = this.options;

        const {id, data} = this.resourceFormStore;
        const {published, publishedState} = data;

        const visibleConditionFulfilled = !visibleCondition || jexl.evalSync(visibleCondition, this.conditionData);

        if (visibleConditionFulfilled) {
            return {
                disabled: !id || !published || publishedState,
                label: translate('sulu_page.delete_draft'),
                onClick: action(() => {
                    this.showDeleteDraftDialog = true;
                }),
                type: 'button' as const,
            };
        }
    }

    @action handleDeleteDraftDialogConfirm = () => {
        const {
            id,
            locale,
            options,
            resourceKey,
        } = this.resourceFormStore;

        assertSet(id, 'id');

        this.deletingDraft = true;

        ResourceRequester.post(
            resourceKey,
            undefined,
            {
                ...options,
                action: 'remove_draft',
                locale,
                id,
            }
        ).then(action((response) => {
            this.deletingDraft = false;
            this.showDeleteDraftDialog = false;
            this.form.showSuccessSnackbar();
            this.resourceFormStore.changeMultiple(response, {isServerValue: true});
            this.resourceFormStore.dirty = false;
        }));
    };

    @action handleDeleteDraftDialogClose = () => {
        this.showDeleteDraftDialog = false;
    };
}
