// @flow
import React from 'react';
import {action, observable, toJS, when} from 'mobx';
import jexl from 'jexl';
import {translate} from '../../../utils/Translator';
import FormOverlay from '../../../containers/FormOverlay';
import MemoryFormStoreFactory from '../../../containers/Form/stores/memoryFormStoreFactory';
import AbstractFormToolbarAction from './AbstractFormToolbarAction';

// A bundle adds its fields by extending this form. Without fields no overlay opens.
const REQUEST_FORM_KEY = 'workflow_transition_request_details';
const REQUEST_DATA_KEY = 'workflowTransitionRequestData';

// The request is applied after the save, so a published page is a draft again by the time it runs.
const PLACE_TO_TRANSITION = {
    draft: 'request_for_review_draft',
    published: 'request_for_review_draft',
    unpublished: 'request_for_review',
};

export default class RequestForPublishToolbarAction extends AbstractFormToolbarAction {
    @observable open: boolean = false;
    @observable pendingTransition: ?string = undefined;
    @observable sending: boolean = false;
    @observable errorMessage: ?string = undefined;
    @observable requestFormStore = MemoryFormStoreFactory.createFromFormKey(REQUEST_FORM_KEY);

    getToolbarItemConfig() {
        const {
            disabled_condition: disabledCondition,
            templates,
            visible_condition: visibleCondition,
        } = this.options;

        const visibleConditionFulfilled = !visibleCondition || jexl.evalSync(visibleCondition, this.conditionData);

        if (!visibleConditionFulfilled) {
            return;
        }

        const {data, dirty, id, saving} = this.resourceFormStore;

        if (!id) {
            // Nothing is saved yet, so the picked template answers, against the list the action carries.
            if (!Array.isArray(templates) || !templates.includes(data.template)) {
                return;
            }

            // What the create form will save is unpublished.
            return this.buildItemConfig('unpublished', dirty, disabledCondition, saving);
        }

        // Saved content carries the answer, normalized off the template it was saved with.
        if (!data.workflowTransitionRequestEnabled) {
            return;
        }

        return this.buildItemConfig(data.workflowPlace, dirty, disabledCondition, saving);
    }

    buildItemConfig(place: mixed, dirty: boolean, disabledCondition: mixed, saving: boolean) {
        const transition = typeof place === 'string' ? PLACE_TO_TRANSITION[place] : undefined;

        if (!transition) {
            return;
        }

        const extraDisabled = disabledCondition ? jexl.evalSync(disabledCondition, this.conditionData) : false;

        return {
            label: translate('sulu_content.workflow_transition_request.request_for_publish'),
            // A published page without changes has nothing to send to review.
            disabled: (place === 'published' && !dirty) || extraDisabled,
            loading: saving,
            onClick: () => {
                this.handleClick(transition);
            },
            type: 'button',
        };
    }

    // The save doubles as the check of the pre-validators, so the overlay only opens for content that
    // passes. The continuation runs after a successful save only, also after a forced one.
    handleClick(transition: string) {
        // Every click starts a save, so a second one while the first runs would create the content twice.
        if (this.resourceFormStore.saving) {
            return;
        }

        when(
            () => !this.requestFormStore.loading,
            action(() => {
                if (this.resourceFormStore.saving) {
                    return;
                }

                this.form.submitAndContinue({action: transition, preValidate: true}, () => {
                    if (Object.keys(this.requestFormStore.schema).length === 0) {
                        return this.send(transition, {});
                    }

                    this.openOverlay(transition);
                });
            })
        );
    }

    @action openOverlay(transition: string) {
        this.pendingTransition = transition;
        this.errorMessage = undefined;
        this.open = true;
    }

    // The overlay closes and the values are dropped on success only. A refused trigger keeps the overlay open
    // with its values, so the author can fix the cause and confirm again. A refusal by the pre-validators
    // shows its own overlay on top.
    @action send(transition: string, data: Object) {
        this.sending = true;
        this.errorMessage = undefined;

        return Promise.resolve(this.form.trigger(transition, {[REQUEST_DATA_KEY]: data})).then(action((response) => {
            this.sending = false;

            if (response) {
                this.open = false;
                this.pendingTransition = undefined;
                this.resetRequestFormStore();

                return;
            }

            const {errors, preValidationResults} = this.form;

            if (!preValidationResults || preValidationResults.length === 0) {
                const lastError = errors && errors.length > 0 ? errors[errors.length - 1] : undefined;
                this.errorMessage = typeof lastError === 'string' ? lastError : undefined;
            }
        }));
    }

    @action resetRequestFormStore() {
        this.requestFormStore = MemoryFormStoreFactory.createFromFormKey(REQUEST_FORM_KEY);
    }

    handleConfirm = () => {
        const transition = this.pendingTransition;

        if (!transition || this.sending) {
            return;
        }

        this.send(transition, toJS(this.requestFormStore.data));
    };

    @action handleClose = () => {
        this.open = false;
        this.pendingTransition = undefined;
        this.errorMessage = undefined;
        this.resetRequestFormStore();

        // The checked content is saved already, so a view postponed for the overlay can follow.
        this.form.runPendingNavigation();
    };

    getNode(index: ?number) {
        return (
            <FormOverlay
                confirmLoading={this.sending}
                confirmText={translate('sulu_admin.confirm')}
                errorMessage={this.errorMessage}
                formStore={this.requestFormStore}
                key={`request-for-publish-${index ?? 0}`}
                onClose={this.handleClose}
                onConfirm={this.handleConfirm}
                open={this.open}
                size="small"
                title={translate('sulu_content.workflow_transition_request.request_for_publish')}
            />
        );
    }
}
