// @flow
import {ResourceFormStore} from '../../../../containers/Form';
import memoryFormStoreFactory from '../../../../containers/Form/stores/memoryFormStoreFactory';
import ResourceStore from '../../../../stores/ResourceStore';
import Router from '../../../../services/Router';
import Form from '../../../../views/Form';
import RequestForPublishToolbarAction from '../../toolbarActions/RequestForPublishToolbarAction';

jest.mock('../../../../containers/Form/stores/memoryFormStoreFactory', () => ({
    createFromFormKey: jest.fn(() => ({
        data: {},
        loading: false,
        schema: {},
    })),
}));

jest.mock('../../../../utils/Translator', () => ({
    translate: jest.fn((key) => key),
}));

jest.mock('../../../../stores/ResourceStore', () => jest.fn(function(resourceKey) {
    this.data = {};
    this.resourceKey = resourceKey;
}));

jest.mock('../../../../containers/Form/stores/ResourceFormStore', () => (
    class {
        resourceStore;
        constructor(resourceStore) {
            this.resourceStore = resourceStore;
        }

        change = jest.fn();

        get dirty() {
            return this.resourceStore.dirty;
        }

        get data() {
            return this.resourceStore.data;
        }

        get id() {
            return this.resourceStore.id;
        }

        get saving() {
            return !!this.resourceStore.saving;
        }

        get resourceKey() {
            return this.resourceStore.resourceKey;
        }
    }
));

jest.mock('../../../../services/Router', () => jest.fn());

jest.mock('../../../../views/Form', () => jest.fn(function() {
    this.submit = jest.fn();
    this.submitAndContinue = jest.fn();
    this.trigger = jest.fn(() => Promise.resolve({}));
    this.runPendingNavigation = jest.fn();
    this.errors = [];
    this.preValidationResults = [];
}));

function createRequestForPublishToolbarAction(options = {}, id = 'saved-id') {
    const resourceStore = new ResourceStore('test');
    resourceStore.id = id;
    const resourceFormStore = new ResourceFormStore(resourceStore, 'test');
    const router = new Router({});
    const form = new Form({
        locales: [],
        resourceStore,
        route: router.route,
        router,
    });

    return new RequestForPublishToolbarAction(resourceFormStore, form, router, [], options, resourceStore);
}

test.each([
    ['unpublished', 'request_for_review'],
    ['draft', 'request_for_review_draft'],
    ['published', 'request_for_review_draft'],
])('Submit the "%s" workflow place with the "%s" transition', (workflowPlace, transition) => {
    const toolbarAction = createRequestForPublishToolbarAction();
    toolbarAction.resourceFormStore.resourceStore.data.workflowTransitionRequestEnabled = true;
    toolbarAction.resourceFormStore.resourceStore.data.workflowPlace = workflowPlace;
    toolbarAction.resourceFormStore.resourceStore.dirty = true;

    const toolbarItemConfig = toolbarAction.getToolbarItemConfig();

    if (!toolbarItemConfig) {
        throw new Error('The toolbarItemConfig should be a value!');
    }

    toolbarItemConfig.onClick();

    expect(toolbarAction.form.submitAndContinue)
        .toHaveBeenCalledWith({action: transition, preValidate: true}, expect.any(Function));
    expect(toolbarAction.form.trigger).not.toHaveBeenCalled();
});

test('Trigger the transition without an overlay when the request has no fields and the check passed', () => {
    const toolbarAction = createRequestForPublishToolbarAction();
    toolbarAction.resourceFormStore.resourceStore.data.workflowTransitionRequestEnabled = true;
    toolbarAction.resourceFormStore.resourceStore.data.workflowPlace = 'draft';

    const toolbarItemConfig = toolbarAction.getToolbarItemConfig();

    if (!toolbarItemConfig) {
        throw new Error('The toolbarItemConfig should be a value!');
    }

    toolbarItemConfig.onClick();
    (toolbarAction.form.submitAndContinue: any).mock.calls[0][1]({id: 'saved-id'});

    expect(toolbarAction.open).toBe(false);
    expect(toolbarAction.form.trigger)
        .toHaveBeenCalledWith('request_for_review_draft', {workflowTransitionRequestData: {}});
});

test.each([
    ['review'],
    ['review_draft'],
])('Return no item config for the "%s" workflow place, which has no request transition', (workflowPlace) => {
    const toolbarAction = createRequestForPublishToolbarAction();
    toolbarAction.resourceFormStore.resourceStore.data.workflowTransitionRequestEnabled = true;
    toolbarAction.resourceFormStore.resourceStore.data.workflowPlace = workflowPlace;

    expect(toolbarAction.getToolbarItemConfig()).toBeUndefined();
});

test('Request the review of what the create form will save, which is unpublished and has no place yet', () => {
    const toolbarAction = createRequestForPublishToolbarAction({templates: ['covered']}, null);
    toolbarAction.resourceFormStore.resourceStore.data.template = 'covered';

    const toolbarItemConfig = toolbarAction.getToolbarItemConfig();

    if (!toolbarItemConfig) {
        throw new Error('The toolbarItemConfig should be a value!');
    }

    expect(toolbarItemConfig).toEqual(expect.objectContaining({disabled: false}));

    toolbarItemConfig.onClick();

    expect(toolbarAction.form.submitAndContinue)
        .toHaveBeenCalledWith({action: 'request_for_review', preValidate: true}, expect.any(Function));
});

test('Return item config with a disabled button for a published page without changes', () => {
    const toolbarAction = createRequestForPublishToolbarAction();
    toolbarAction.resourceFormStore.resourceStore.data.workflowTransitionRequestEnabled = true;
    toolbarAction.resourceFormStore.resourceStore.data.workflowPlace = 'published';
    toolbarAction.resourceFormStore.resourceStore.dirty = false;

    expect(toolbarAction.getToolbarItemConfig()).toEqual(expect.objectContaining({disabled: true}));
});

test('Return item config with an enabled button for a published page with changes', () => {
    const toolbarAction = createRequestForPublishToolbarAction();
    toolbarAction.resourceFormStore.resourceStore.data.workflowTransitionRequestEnabled = true;
    toolbarAction.resourceFormStore.resourceStore.data.workflowPlace = 'published';
    toolbarAction.resourceFormStore.resourceStore.dirty = true;

    expect(toolbarAction.getToolbarItemConfig()).toEqual(expect.objectContaining({disabled: false}));
});

test('Return item config with an enabled button while the form is dirty, because the action saves first', () => {
    const toolbarAction = createRequestForPublishToolbarAction();
    toolbarAction.resourceFormStore.resourceStore.data.workflowTransitionRequestEnabled = true;
    toolbarAction.resourceFormStore.resourceStore.data.workflowPlace = 'draft';
    toolbarAction.resourceFormStore.resourceStore.dirty = true;

    expect(toolbarAction.getToolbarItemConfig()).toEqual(expect.objectContaining({disabled: false}));
});

test('Return item config with disabled button if passed disabled_condition is met', () => {
    const toolbarAction = createRequestForPublishToolbarAction({disabled_condition: 'title == nil'});
    toolbarAction.resourceFormStore.resourceStore.data.workflowTransitionRequestEnabled = true;
    toolbarAction.resourceFormStore.resourceStore.data.workflowPlace = 'draft';

    expect(toolbarAction.getToolbarItemConfig()).toEqual(expect.objectContaining({disabled: true}));
});

test('Return no item config if passed visible_condition is not met', () => {
    const toolbarAction = createRequestForPublishToolbarAction({visible_condition: '_permissions.edit'});
    toolbarAction.resourceFormStore.resourceStore.data.workflowTransitionRequestEnabled = true;
    toolbarAction.resourceFormStore.resourceStore.data.workflowPlace = 'draft';
    toolbarAction.resourceFormStore.resourceStore.data._permissions = {edit: false};

    expect(toolbarAction.getToolbarItemConfig()).toBeUndefined();
});

test('Offer nothing on the create form when no workflow covers the picked template', () => {
    const toolbarAction = createRequestForPublishToolbarAction({templates: ['covered']}, null);
    toolbarAction.resourceFormStore.resourceStore.data.template = 'not-covered';

    expect(toolbarAction.getToolbarItemConfig()).toBeUndefined();
});

test('Offer nothing for saved content that no workflow covers', () => {
    const toolbarAction = createRequestForPublishToolbarAction();
    toolbarAction.resourceFormStore.resourceStore.data.workflowPlace = 'draft';

    expect(toolbarAction.getToolbarItemConfig()).toBeUndefined();
});

test('Open the overlay only after the check passed when the request form has fields', () => {
    memoryFormStoreFactory.createFromFormKey.mockReturnValueOnce({
        data: {},
        loading: false,
        schema: {publishAt: {}},
    });

    const toolbarAction = createRequestForPublishToolbarAction();
    toolbarAction.resourceFormStore.resourceStore.data.workflowTransitionRequestEnabled = true;
    toolbarAction.resourceFormStore.resourceStore.data.workflowPlace = 'draft';

    const toolbarItemConfig = toolbarAction.getToolbarItemConfig();

    if (!toolbarItemConfig) {
        throw new Error('The toolbarItemConfig should be a value!');
    }

    toolbarItemConfig.onClick();

    // Red checks never run the continuation, so the overlay stays closed until the save succeeded.
    expect(toolbarAction.open).toBe(false);
    expect(toolbarAction.form.submitAndContinue)
        .toHaveBeenCalledWith({action: 'request_for_review_draft', preValidate: true}, expect.any(Function));

    (toolbarAction.form.submitAndContinue: any).mock.calls[0][1]({id: 'saved-id'});

    expect(toolbarAction.open).toBe(true);
    expect(toolbarAction.form.trigger).not.toHaveBeenCalled();
});

test('Submit the transition with the data of the request form when the overlay is confirmed', () => {
    memoryFormStoreFactory.createFromFormKey.mockReturnValueOnce({
        data: {publishAt: '2026-12-01T10:00:00+00:00'},
        loading: false,
        schema: {publishAt: {}},
    });

    const toolbarAction = createRequestForPublishToolbarAction();
    toolbarAction.resourceFormStore.resourceStore.data.workflowTransitionRequestEnabled = true;
    toolbarAction.resourceFormStore.resourceStore.data.workflowPlace = 'draft';

    const toolbarItemConfig = toolbarAction.getToolbarItemConfig();

    if (!toolbarItemConfig) {
        throw new Error('The toolbarItemConfig should be a value!');
    }

    toolbarItemConfig.onClick();
    (toolbarAction.form.submitAndContinue: any).mock.calls[0][1]({id: 'saved-id'});
    toolbarAction.handleConfirm();

    // The overlay stays until the trigger answered, so a refusal can show its error in it.
    expect(toolbarAction.open).toBe(true);
    expect(toolbarAction.form.submitAndContinue).toHaveBeenCalledTimes(1);
    expect(toolbarAction.form.trigger).toHaveBeenCalledWith(
        'request_for_review_draft',
        {workflowTransitionRequestData: {publishAt: '2026-12-01T10:00:00+00:00'}}
    );
});

test('Submit nothing when the overlay is closed', () => {
    memoryFormStoreFactory.createFromFormKey.mockReturnValueOnce({
        data: {},
        loading: false,
        schema: {publishAt: {}},
    });

    const toolbarAction = createRequestForPublishToolbarAction();
    toolbarAction.resourceFormStore.resourceStore.data.workflowTransitionRequestEnabled = true;
    toolbarAction.resourceFormStore.resourceStore.data.workflowPlace = 'draft';

    const toolbarItemConfig = toolbarAction.getToolbarItemConfig();

    if (!toolbarItemConfig) {
        throw new Error('The toolbarItemConfig should be a value!');
    }

    toolbarItemConfig.onClick();
    (toolbarAction.form.submitAndContinue: any).mock.calls[0][1]({id: 'saved-id'});
    toolbarAction.handleClose();

    expect(toolbarAction.open).toBe(false);
    expect(toolbarAction.form.trigger).not.toHaveBeenCalled();
    expect(toolbarAction.form.runPendingNavigation).toHaveBeenCalled();
});

function createActionWithRequestForm(data) {
    memoryFormStoreFactory.createFromFormKey.mockReturnValueOnce({data, loading: false, schema: {message: {}}});

    const toolbarAction = createRequestForPublishToolbarAction();
    toolbarAction.resourceFormStore.resourceStore.data.workflowTransitionRequestEnabled = true;
    toolbarAction.resourceFormStore.resourceStore.data.workflowPlace = 'draft';

    const toolbarItemConfig = toolbarAction.getToolbarItemConfig();

    if (!toolbarItemConfig) {
        throw new Error('The toolbarItemConfig should be a value!');
    }

    toolbarItemConfig.onClick();

    return toolbarAction;
}

function confirmRequestForm(toolbarAction) {
    (toolbarAction.form.submitAndContinue: any).mock.calls[0][1]({id: 'saved-id'});
    toolbarAction.handleConfirm();
}

test.each([
    ['a refusal of the bundle validator', [], 'Date is in the past', 'Date is in the past'],
    ['a refusal by the pre-validators', [{key: 'seo_required', passed: false}], undefined, undefined],
])('Keep the overlay open with its values after %s', async(name, preValidationResults, error, expectedMessage) => {
    const toolbarAction = createActionWithRequestForm({message: 'Please check'});
    (toolbarAction.form.trigger: any).mockImplementation(() => {
        if (error) {
            toolbarAction.form.errors.push(error);
        }
        toolbarAction.form.preValidationResults = preValidationResults;

        return Promise.resolve(undefined);
    });

    confirmRequestForm(toolbarAction);
    expect(toolbarAction.sending).toBe(true);
    await Promise.resolve();
    await Promise.resolve();

    expect(toolbarAction.sending).toBe(false);
    expect(toolbarAction.open).toBe(true);
    expect(toolbarAction.pendingTransition).toBe('request_for_review_draft');
    expect(toolbarAction.errorMessage).toBe(expectedMessage);
    expect(toolbarAction.requestFormStore.data).toEqual({message: 'Please check'});

    // The next confirm sends the same values again.
    toolbarAction.handleConfirm();

    expect(toolbarAction.form.trigger).toHaveBeenCalledTimes(2);
    expect(toolbarAction.form.trigger).toHaveBeenLastCalledWith(
        'request_for_review_draft',
        {workflowTransitionRequestData: {message: 'Please check'}}
    );
});

test('Send the trigger once when the overlay is confirmed twice while it runs', () => {
    const toolbarAction = createActionWithRequestForm({message: 'Please check'});

    confirmRequestForm(toolbarAction);
    toolbarAction.handleConfirm();

    expect(toolbarAction.form.trigger).toHaveBeenCalledTimes(1);
});

test('Close the overlay after the trigger succeeded', async() => {
    const toolbarAction = createActionWithRequestForm({message: 'Please check'});

    confirmRequestForm(toolbarAction);
    await Promise.resolve();
    await Promise.resolve();

    expect(toolbarAction.open).toBe(false);
    expect(toolbarAction.pendingTransition).toBeUndefined();
});

test('Start with an empty request form after the trigger succeeded', async() => {
    const toolbarAction = createActionWithRequestForm({message: 'Please check'});

    confirmRequestForm(toolbarAction);
    expect(toolbarAction.requestFormStore.data).toEqual({message: 'Please check'});
    await Promise.resolve();
    await Promise.resolve();

    expect(toolbarAction.requestFormStore.data).toEqual({});
});

test('Drop the entered values when the overlay is closed without confirming', () => {
    const toolbarAction = createActionWithRequestForm({message: 'Please check'});

    toolbarAction.handleClose();

    expect(toolbarAction.requestFormStore.data).toEqual({});
});

test('Run the check once when the button is clicked twice while the first save is running', () => {
    const toolbarAction = createActionWithRequestForm({message: 'Please check'});
    const resourceStore = toolbarAction.resourceFormStore.resourceStore;

    // The first click starts the save, which marks the store as saving until the response arrives.
    (toolbarAction.form.submitAndContinue: any).mockImplementation(() => {
        resourceStore.saving = true;
    });

    const toolbarItemConfig = toolbarAction.getToolbarItemConfig();

    if (!toolbarItemConfig) {
        throw new Error('The toolbarItemConfig should be a value!');
    }

    // The click of createActionWithRequestForm ran before the mock marked the store, so reset it.
    (toolbarAction.form.submitAndContinue: any).mockClear();
    toolbarItemConfig.onClick();
    toolbarItemConfig.onClick();

    expect(toolbarAction.form.submitAndContinue).toHaveBeenCalledTimes(1);
    expect(toolbarAction.getToolbarItemConfig()).toEqual(expect.objectContaining({loading: true}));
});
