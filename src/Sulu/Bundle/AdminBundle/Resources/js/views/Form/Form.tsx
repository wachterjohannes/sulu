import React from 'react';
import {action, computed, decorate, isArrayLike, observable, toJS} from 'mobx';
import equals from 'fast-deep-equal';
import log from 'loglevel';
import {extendable} from '../../compat/extendable';
import Dialog from '../../components/Dialog';
import {ERROR_CODE_PRE_VALIDATION_FAILED} from '../../constants';
import PublishIndicator from '../../components/PublishIndicator';
import {default as FormContainer, ResourceFormStore, resourceFormStoreFactory} from '../../containers/Form';
import {withToolbar} from '../../containers/Toolbar';
import ResourceStore from '../../stores/ResourceStore';
import CollaborationStore from '../../stores/CollaborationStore';
import assertSet from '../../services/assertSet';
import getWorkflowDots from '../../utils/getWorkflowDots';
import {translate} from '../../utils/Translator';
import {Route} from '../../services/Router';
import ResourceRequester from '../../services/ResourceRequester';
import PreValidationOverlay from './components/PreValidationOverlay';
import WorkflowTransitionRequestTimeline from './components/WorkflowTransitionRequestTimeline';
import formToolbarActionRegistry from './registries/formToolbarActionRegistry';
import AbstractFormToolbarAction from './toolbarActions/AbstractFormToolbarAction';
import formStyles from './form.scss';
import type {PreValidationResult} from './components/types';
import type {ToolbarErrorType} from '../../containers/Toolbar/types';
import type {AttributeMap, UpdateRouteMethod} from '../../services/Router/types';
import type {ViewProps} from '../../containers/ViewRenderer';
import type {IObservableValue} from 'mobx';
import type {ComponentRef, ReactNode} from 'react';

type Props = Omit<ViewProps, 'locales' | 'resourceStore' | 'title'> & {
    locales: Array<string>,
    resourceStore: ResourceStore,
    title?: string,
};

const FORM_STORE_UPDATE_ROUTE_HOOK_PRIORITY = 2048;

const HAS_CHANGED_ERROR_CODE = 1102;

type SaveContinuation = (response: Record<string, any>) => unknown;

interface FormSelf {
    resourceStore: ResourceStore,
    resourceFormStore: ResourceFormStore,
    collaborationStore: CollaborationStore | null | undefined,
    form: ComponentRef<typeof FormContainer> | null | undefined,
    errors: Array<ToolbarErrorType>,
    warnings: Array<ToolbarErrorType>,
    preValidationResults: Array<PreValidationResult>,
    showSuccess: IObservableValue<boolean>,
    toolbarActions: Array<AbstractFormToolbarAction>,
    showDirtyWarning: boolean,
    showHasChangedWarning: boolean,
    postponedSaveOptions: Record<string, any> | undefined,
    postponedSaveContinuation: SaveContinuation | null | undefined,
    submitContinuation: SaveContinuation | null | undefined,
    navigateAfterPreValidation: (() => void) | null | undefined,
    postponedUpdateRouteMethod: UpdateRouteMethod | null | undefined,
    postponedRoute: Route | null | undefined,
    postponedRouteAttributes: AttributeMap | null | undefined,
    checkFormStoreDirtyStateBeforeNavigationDisposer: () => void,
    readonly hasOwnResourceStore: boolean,
    readonly locales: Array<string>,
    readonly id: string | number | undefined,
    readonly resourceKey: string,
    readonly formKey: string,
    readonly formStoreOptions: Record<string, any>,
    readonly metadataOptions: Record<string, any>,
    createResourceFormStore: () => void,
    createCollaborationStore: () => void,
    checkFormStoreDirtyStateBeforeNavigation: (
        route?: Route | null | undefined,
        attributes?: AttributeMap | null | undefined,
        updateRouteMethod?: UpdateRouteMethod | null | undefined
    ) => boolean,
    handleWarningCloseClick: () => void,
    showSuccessSnackbar: () => void,
    submit: (options?: string | null | undefined | {[key: string]: any}) => void,
    submitAndContinue: (
        options: {[key: string]: any},
        continuation: SaveContinuation
    ) => ReturnType<ComponentRef<typeof FormContainer>['submit']>,
    handleSubmit: (options?: string | null | undefined | {[key: string]: any}) => Promise<void | Record<string, any>>,
    handleSuccess: () => void,
    save: (
        options?: Record<string, any> | null | undefined,
        continuation?: SaveContinuation | null | undefined
    ) => Promise<void | Record<string, any>>,
    trigger: (transition: string) => Promise<void | Record<string, any>>,
    showPreValidationResults: (preValidationResults: Array<PreValidationResult>) => void,
    handleTransitionError: (error: Record<string, any>) => void,
    navigateBack: () => void,
    handleError: () => void,
    handlePreValidationClose: () => void,
    clearErrors: () => void,
    handleMissingTypeCancel: () => void,
    handleDirtyWarningCancelClick: () => void,
    handleDirtyWarningConfirmClick: () => void,
    handleHasChangedWarningCancelClick: () => void,
    handleHasChangedWarningConfirmClick: () => void,
    setFormRef: (form?: ComponentRef<typeof FormContainer> | null | undefined) => void,
    handleWorkflowTransitionRequestCancel: () => void,
}

/** The instance of the view, e.g. available as "form" in the toolbar actions. */
export type FormView = FormSelf & {props: Props};

const Form = extendable(function Form(props: Props, self: FormSelf) {
    const {
        route: {
            options: {
                titleVisible = false,
            },
        },
        router,
        title,
    } = props;

    return (
        <div className={formStyles.form}>
            {titleVisible && title && <h1>{title}</h1>}
            <FormContainer
                locales={self.locales}
                onError={self.handleError}
                onMissingTypeCancel={self.handleMissingTypeCancel}
                onSubmit={self.handleSubmit}
                onSuccess={self.handleSuccess}
                ref={self.setFormRef}
                router={router}
                store={self.resourceFormStore}
            />
            {self.toolbarActions.map((toolbarAction, index) => toolbarAction.getNode(index))}
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmText={translate('sulu_admin.confirm')}
                onCancel={self.handleDirtyWarningCancelClick}
                onConfirm={self.handleDirtyWarningConfirmClick}
                open={self.showDirtyWarning}
                title={translate('sulu_admin.dirty_warning_dialog_title')}
            >
                {translate('sulu_admin.dirty_warning_dialog_text')}
            </Dialog>
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmText={translate('sulu_admin.confirm')}
                onCancel={self.handleHasChangedWarningCancelClick}
                onConfirm={self.handleHasChangedWarningConfirmClick}
                open={self.showHasChangedWarning}
                title={translate('sulu_admin.has_changed_warning_dialog_title')}
            >
                {translate('sulu_admin.has_changed_warning_dialog_text')}
            </Dialog>
            <PreValidationOverlay
                onClose={self.handlePreValidationClose}
                open={self.preValidationResults.length > 0}
                results={self.preValidationResults}
            />
        </div>
    );
}, {
    setup(self) {
        self.showSuccess = observable.box(false);

        self.createResourceFormStore = () => {
            const {resourceStore, router} = self.props;
            const {
                route: {
                    options: {
                        idQueryParameter,
                    },
                },
            } = router;

            if (!resourceStore) {
                throw new Error(
                    'The view "Form" needs a resourceStore to work properly.'
                    + 'Did you maybe forget to make this view a child of a "ResourceTabs" view?'
                );
            }

            if (self.hasOwnResourceStore) {
                let locale = resourceStore.locale;
                if (!locale && self.locales) {
                    locale = observable.box<string>() as IObservableValue<string>;
                }

                if (idQueryParameter) {
                    self.resourceStore = new ResourceStore(
                        self.resourceKey,
                        self.id,
                        {locale},
                        self.formStoreOptions,
                        idQueryParameter
                    );
                } else {
                    self.resourceStore = new ResourceStore(self.resourceKey, self.id, {locale}, self.formStoreOptions);
                }
            } else {
                self.resourceStore = resourceStore;
            }

            self.resourceFormStore = resourceFormStoreFactory.createFromResourceStore(
                self.resourceStore,
                self.formKey,
                self.formStoreOptions,
                self.metadataOptions
            );

            if (self.resourceStore.locale) {
                router.bind('locale', self.resourceStore.locale);
            }
        };

        self.createCollaborationStore = () => {
            if (self.resourceKey && self.id) {
                self.collaborationStore = new CollaborationStore(self.resourceKey, self.id);
            }
        };

        self.checkFormStoreDirtyStateBeforeNavigation = action((
            route?: Route | null | undefined,
            attributes?: AttributeMap | null | undefined,
            updateRouteMethod?: UpdateRouteMethod | null | undefined
        ) => {
            if (!self.resourceFormStore.dirty) {
                return true;
            }

            const {route: viewRoute, router} = self.props;
            if (router.route !== viewRoute) {
                // If the route of this view does not match the currently active route anymore, then another view has
                // already been loaded, and the warning does not need to be shown anymore. This happens e.g. when this
                // view navigates to a Tab view, which will in turn do a redirect.
                return true;
            }

            if (
                self.showDirtyWarning === true
                && self.postponedRoute === route
                && equals(self.postponedRouteAttributes, attributes)
                && self.postponedUpdateRouteMethod === updateRouteMethod
            ) {
                // If the warning has already been displayed for the exact same route and attributes we can assume that
                // the confirm button in the warning has been clicked, since it calls the same routing action again.
                return true;
            }

            if (!route && !attributes && !updateRouteMethod) {
                // If none of these attributes are set the call comes because the user wants to close the window
                return false;
            }

            self.showDirtyWarning = true;
            self.postponedUpdateRouteMethod = updateRouteMethod;
            self.postponedRoute = route;
            self.postponedRouteAttributes = attributes;

            return false;
        });

        self.handleWarningCloseClick = action(() => {
            self.warnings.pop();
        });

        self.showSuccessSnackbar = action(() => {
            self.showSuccess.set(true);
        });

        self.submit = action((options?: string | null | undefined | {[key: string]: any}) => {
            if (typeof options === 'string') {
                log.warn(
                    'Passing a string to the "submit" method is deprecated since 2.2 and will be removed. ' +
                    'Pass an object with an "action" property instead.'
                );
            }

            assertSet(self.form, 'form reference');
            self.form.submit(options);
        });

        /**
         * Submits the form through its validation and runs the continuation after the save, also after a forced one.
         */
        self.submitAndContinue = (options: {[key: string]: any}, continuation: SaveContinuation) => {
            assertSet(self.form, 'form reference');

            self.submitContinuation = continuation;

            try {
                return self.form.submit(options);
            } finally {
                // An invalid form never reaches handleSubmit, so the continuation must not wait for the next save.
                self.submitContinuation = undefined;
            }
        };

        self.handleSubmit = (options?: string | null | undefined | {[key: string]: any}) => {
            if (typeof options === 'string') {
                log.warn(
                    'Passing a string to the "submit" method is deprecated since 2.2 and will be removed. ' +
                    'Pass an object with an "action" property instead.'
                );

                options = {action: options};
            }

            const continuation = self.submitContinuation;
            self.submitContinuation = undefined;

            return self.save(options, continuation);
        };

        self.handleSuccess = () => {
            self.showSuccessSnackbar();
        };

        self.save = (
            options?: Record<string, any> | null | undefined,
            continuation?: SaveContinuation | null | undefined
        ) => {
            const {resourceStore, router} = self.props;

            const {
                attributes,
                route: {
                    options: {
                        editView,
                        routerAttributesToEditView,
                    },
                },
            } = router;

            if (editView) {
                resourceStore.destroy();
            }

            const saveOptions = {...options};

            const editViewParameters: Record<string, unknown> = {};

            if (routerAttributesToEditView) {
                Object.keys(toJS(routerAttributesToEditView)).forEach((key) => {
                    const formOptionKey = routerAttributesToEditView[key];
                    const attributeName = isNaN(Number(key)) ? key : routerAttributesToEditView[key];

                    editViewParameters[formOptionKey] = attributes[attributeName];
                });
            }

            return self.resourceFormStore.save(saveOptions)
                .then((response) => {
                    self.showSuccessSnackbar();
                    self.clearErrors();

                    const navigateToEditView = editView
                        ? () => router.navigate(
                            editView,
                            {
                                id: resourceStore.id,
                                locale: resourceStore.locale,
                                ...editViewParameters,
                            }
                        )
                        : undefined;

                    if (!continuation) {
                        navigateToEditView?.();

                        return response;
                    }

                    return Promise.resolve(continuation(response)).then(() => {
                        // The form is gone after the navigation, so a refusal the continuation reports to it
                        // must be read first.
                        if (navigateToEditView && self.preValidationResults.length > 0) {
                            self.navigateAfterPreValidation = navigateToEditView;
                        } else if (self.errors.length === 0) {
                            navigateToEditView?.();
                        }

                        return response;
                    });
                })
                .catch(action((error) => {
                    if (error.code === HAS_CHANGED_ERROR_CODE) {
                        self.showHasChangedWarning = true;
                        self.postponedSaveOptions = options || undefined;
                        self.postponedSaveContinuation = continuation;

                        return;
                    }

                    self.handleTransitionError(error);

                    // A refused request turned the create into an edit, so the view follows once the
                    // overlay is closed: the tabs it asks to fill are on the edit form.
                    if (editView && resourceStore.id && error.code === ERROR_CODE_PRE_VALIDATION_FAILED) {
                        self.navigateAfterPreValidation = () => router.navigate(
                            editView,
                            {
                                id: resourceStore.id,
                                locale: resourceStore.locale,
                                ...editViewParameters,
                            }
                        );
                    }
                }));
        };

        // A transition on locked content carries no form: the workflow refuses a write while a review
        // is open, so what goes live is what the reviewers saw.
        self.trigger = (transition: string) => {
            const {id, locale, options, resourceKey} = self.resourceFormStore;

            return ResourceRequester.post(resourceKey, undefined, {...options, action: transition, id, locale})
                .then(action((response) => {
                    self.resourceFormStore.changeMultiple(response, {isServerValue: true});
                    self.resourceFormStore.dirty = false;
                    self.showSuccessSnackbar();
                    self.clearErrors();

                    return response;
                }))
                .catch((error) => {
                    // The Requester rejects with the raw response, whose body carries the code and the checks.
                    if (error && typeof error.json === 'function') {
                        return error.json().then(self.handleTransitionError, () => self.handleTransitionError({}));
                    }

                    return self.handleTransitionError(error);
                });
        };

        self.showPreValidationResults = action((preValidationResults: Array<PreValidationResult>) => {
            self.preValidationResults = preValidationResults;
        });

        self.handleTransitionError = action((error: Record<string, any>) => {
            const {resourceStore} = self.props;

            // Every pre-validator travels as its own row, so the overlay lists them instead of one
            // snackbar line.
            if (error.code === ERROR_CODE_PRE_VALIDATION_FAILED && error.preValidationResults) {
                self.showPreValidationResults(error.preValidationResults);

                // A create has to take over the id the error carries, or the retry posts the
                // same content again and creates a second resource.
                if (!resourceStore.id && error.id) {
                    resourceStore.set('id', error.id);
                }

                // The content is written before the transition is applied, so the store has to catch
                // up: a stale `_hash` trips the has-changed dialog on the next save. A no-op without an id.
                resourceStore.reload();

                // What the author typed is on the server, so leaving the form dirty would ask them to
                // discard stored changes.
                self.resourceFormStore.dirty = false;

                return;
            }

            self.errors.push(error.detail || error.title || translate('sulu_admin.form_save_server_error'));
        });

        self.navigateBack = () => {
            const {router} = self.props;
            const {
                attributes,
                route: {
                    options: {
                        backView,
                        routerAttributesToBackView,
                    },
                },
            } = router;

            if (!backView) {
                return;
            }

            const backViewParameters: Record<string, unknown> = {};

            if (routerAttributesToBackView) {
                Object.keys(toJS(routerAttributesToBackView)).forEach((key) => {
                    const formOptionKey = routerAttributesToBackView[key];
                    const attributeName = isNaN(Number(key)) ? key : routerAttributesToBackView[key];

                    backViewParameters[formOptionKey] = attributes[attributeName];
                });
            }

            if (self.resourceStore.locale) {
                backViewParameters.locale = self.resourceStore.locale.get();
            }

            router.restore(backView, backViewParameters);
        };

        self.handleError = () => {
            self.errors.push(translate('sulu_admin.form_contains_invalid_values'));
        };

        self.handlePreValidationClose = action(() => {
            self.preValidationResults = [];

            const navigate = self.navigateAfterPreValidation;
            self.navigateAfterPreValidation = undefined;
            navigate?.();
        });

        self.clearErrors = action(() => {
            self.errors.splice(0, self.errors.length);
        });

        self.handleMissingTypeCancel = () => {
            self.navigateBack();
        };

        self.handleDirtyWarningCancelClick = action(() => {
            self.showDirtyWarning = false;
            self.postponedUpdateRouteMethod = undefined;
            self.postponedRoute = undefined;
            self.postponedRouteAttributes = undefined;
        });

        self.handleDirtyWarningConfirmClick = action(() => {
            assertSet(self.postponedUpdateRouteMethod, 'postponedUpdateRouteMethod');
            assertSet(self.postponedRoute, 'postponedRoute');
            assertSet(self.postponedRouteAttributes, 'postponedRouteAttributes');

            self.postponedUpdateRouteMethod(self.postponedRoute.name, self.postponedRouteAttributes);
            self.postponedUpdateRouteMethod = undefined;
            self.postponedRoute = undefined;
            self.postponedRouteAttributes = undefined;
            self.showDirtyWarning = false;
        });

        self.handleHasChangedWarningCancelClick = action(() => {
            self.showHasChangedWarning = false;
            self.postponedSaveOptions = undefined;
            self.postponedSaveContinuation = undefined;
        });

        self.handleHasChangedWarningConfirmClick = action(() => {
            self.save({...self.postponedSaveOptions, force: true}, self.postponedSaveContinuation);
            self.showHasChangedWarning = false;
            self.postponedSaveOptions = undefined;
            self.postponedSaveContinuation = undefined;
        });

        self.setFormRef = (form?: ComponentRef<typeof FormContainer> | null | undefined) => {
            self.form = form;
        };

        self.handleWorkflowTransitionRequestCancel = () => {
            const cancelTransition = self.resourceFormStore.data.workflowPlace === 'review_draft'
                ? 'cancel_review_draft'
                : 'cancel_review';

            self.trigger(cancelTransition);
        };

        const {router} = self.props;

        self.createResourceFormStore();
        self.createCollaborationStore();

        self.checkFormStoreDirtyStateBeforeNavigationDisposer = router.addUpdateRouteHook(
            self.checkFormStoreDirtyStateBeforeNavigation,
            FORM_STORE_UPDATE_ROUTE_HOOK_PRIORITY
        );
    },
    methods: {
        errors: [] as Array<ToolbarErrorType>,

        warnings: [] as Array<ToolbarErrorType>,

        preValidationResults: [] as Array<PreValidationResult>,

        toolbarActions: [] as Array<AbstractFormToolbarAction>,

        showDirtyWarning: false,

        showHasChangedWarning: false,

        componentDidUpdate(prevProps: Props) {
            if (!equals(this.props.locales, prevProps.locales)) {
                this.toolbarActions.forEach((toolbarAction) => {
                    toolbarAction.setLocales(this.locales);
                });
            }
        },

        get hasOwnResourceStore(): boolean {
            const {resourceStore} = this.props;

            return !!this.resourceKey && resourceStore.resourceKey !== this.resourceKey;
        },

        get locales(): Array<string> {
            const {
                locales: propsLocales,
                route: {
                    options: {
                        locales: routeLocales,
                    },
                },
            } = this.props;

            return routeLocales ? routeLocales : propsLocales;
        },

        get id(): string | number | undefined {
            const {
                router: {
                    attributes: {
                        id,
                    },
                },
            } = this.props;

            if (id !== undefined && typeof id !== 'string' && typeof id !== 'number') {
                throw new Error('The "id" router attribute must be a string or a number if given!');
            }

            return id;
        },

        get resourceKey(): string {
            const {
                route: {
                    options: {
                        resourceKey,
                    },
                },
            } = this.props;

            return resourceKey;
        },

        get formKey(): string {
            const {
                route: {
                    options: {
                        formKey,
                    },
                },
            } = this.props;

            if (!formKey) {
                throw new Error('The route does not define the mandatory "formKey" option');
            }

            return formKey;
        },

        get formStoreOptions(): Record<string, any> {
            const {
                attributes,
                route: {
                    options: {
                        requestParameters = {},
                        routerAttributesToFormRequest = {},
                    },
                },
            } = this.props.router;

            const formStoreOptions = requestParameters ? requestParameters : {};
            Object.keys(toJS(routerAttributesToFormRequest)).forEach((key) => {
                const formOptionKey = routerAttributesToFormRequest[key];
                const attributeName = isNaN(Number(key)) ? key : toJS(routerAttributesToFormRequest[key]);

                formStoreOptions[formOptionKey] = attributes[attributeName];
            });

            return formStoreOptions;
        },

        get metadataOptions(): Record<string, any> {
            const {
                attributes,
                route: {
                    options: {
                        routerAttributesToFormMetadata = {},
                        metadataRequestParameters = {},
                    },
                },
            } = this.props.router;

            const metadataOptions = {...metadataRequestParameters};

            Object.keys(toJS(routerAttributesToFormMetadata)).forEach((key) => {
                const listOptionKey = routerAttributesToFormMetadata[key];
                const attributeName = isNaN(Number(key)) ? key : toJS(routerAttributesToFormMetadata[key]);

                metadataOptions[listOptionKey] = attributes[attributeName];
            });

            return metadataOptions;
        },

        componentDidMount() {
            const {resourceStore: parentResourceStore, router} = this.props;
            const {
                route: {
                    options: {
                        toolbarActions: rawToolbarActions,
                    },
                },
            } = router;

            if (!isArrayLike(rawToolbarActions)) {
                throw new Error('The view "Form" needs some defined toolbarActions to work properly!');
            }

            const toolbarActions = toJS(rawToolbarActions);

            toolbarActions.forEach((toolbarAction) => {
                if (typeof toolbarAction !== 'object') {
                    throw new Error(
                        'The value of a toolbarAction entry must be an object, but ' + typeof toolbarAction
                        + ' was given!'
                    );
                }
            });

            this.toolbarActions = toolbarActions.map((toolbarAction): AbstractFormToolbarAction => {
                const ToolbarAction = formToolbarActionRegistry.get(toolbarAction.type);

                return new ToolbarAction(
                    this.resourceFormStore,
                    this,
                    router,
                    this.locales,
                    toolbarAction.options,
                    parentResourceStore
                );
            });
        },

        componentWillUnmount() {
            this.checkFormStoreDirtyStateBeforeNavigationDisposer();

            this.resourceFormStore.destroy();

            if (this.collaborationStore) {
                this.collaborationStore.destroy();
            }

            if (this.hasOwnResourceStore) {
                this.resourceStore.destroy();
            }

            this.toolbarActions.forEach((toolbarAction) => toolbarAction.destroy());
        },
    },
});

decorate(Form, {
    errors: observable,
    warnings: observable,
    preValidationResults: observable,
    toolbarActions: observable,
    showDirtyWarning: observable,
    showHasChangedWarning: observable,
    hasOwnResourceStore: computed,
    locales: computed.struct,
    id: computed,
    resourceKey: computed,
    formKey: computed,
    formStoreOptions: computed,
    metadataOptions: computed,
    componentDidMount: action,
});

export default withToolbar(Form, function(this: FormView) {
    const {router} = this.props;
    const {
        route: {
            options: {
                backView,
            },
        },
    } = router;
    const {errors, resourceStore, showSuccess} = this;

    const backButton = backView
        ? {
            onClick: this.navigateBack,
        }
        : undefined;
    const locale = this.locales
        ? {
            value: (resourceStore.locale as IObservableValue<string>).get(),
            onChange: (locale: string) => {
                router.navigate(router.route.name, {...router.attributes, locale});
            },
            options: this.locales.map((locale) => ({
                value: locale,
                label: locale,
            })),
        }
        : undefined;

    const items = this.toolbarActions
        .map((toolbarAction) => toolbarAction.getLockAwareToolbarItemConfig())
        .filter((item) => item != null);

    const icons: Array<ReactNode> = [];
    const formData = this.resourceFormStore.data;

    if (formData.hasOwnProperty('publishedState') || formData.hasOwnProperty('published')
        || formData.hasOwnProperty('workflowPlace')
    ) {
        const {publishedState, published, workflowPlace} = formData;
        const activeWorkflowTransitionRequest = formData.activeWorkflowTransitionRequest;

        const indicator = (
            <PublishIndicator
                {...getWorkflowDots(
                    workflowPlace,
                    publishedState === undefined ? false : !publishedState,
                    published === undefined ? false : !!published
                )}
            />
        );

        icons.push(
            activeWorkflowTransitionRequest
                ? (
                    <WorkflowTransitionRequestTimeline
                        key="publish"
                        request={activeWorkflowTransitionRequest}
                    >
                        {indicator}
                    </WorkflowTransitionRequestTimeline>
                )
                : React.cloneElement(indicator, {key: 'publish'})
        );
    }

    const warnings: Array<ToolbarErrorType> = [];
    if (this.collaborationStore && this.collaborationStore.collaborations.length > 0) {
        warnings.push([
            translate('sulu_admin.form_used_by'),
            this.collaborationStore.collaborations.map((collaboration) => collaboration.fullName).join(', '),
        ].join(' '));
    }
    warnings.push(...this.warnings);

    if (this.resourceFormStore.locked) {
        const activeWorkflowTransitionRequest = formData.activeWorkflowTransitionRequest;
        const status = activeWorkflowTransitionRequest && activeWorkflowTransitionRequest.status;

        const statusMessage = activeWorkflowTransitionRequest?.statusMessage;
        let message;
        if (statusMessage) {
            message = translate(statusMessage.message, statusMessage.parameters);
        } else if (status === 'approved') {
            message = translate('sulu_content.workflow_transition_request.banner_approved');
        } else {
            message = translate('sulu_content.workflow_transition_request.banner_pending');
        }

        // Cancelling takes the edit permission, which the request answers for content without
        // object security.
        const canCancel = !!activeWorkflowTransitionRequest?.permissions?.cancel;

        warnings.push({
            actions: canCancel
                ? [{
                    label: translate('sulu_content.workflow_transition_request.cancel_request_action'),
                    onClick: this.handleWorkflowTransitionRequestCancel,
                }]
                : [],
            message,
            title: translate(status === 'approved'
                ? 'sulu_content.workflow_transition_request.banner_title_approved'
                : 'sulu_content.workflow_transition_request.banner_title'),
        });
    }

    // Only the last warning renders and closing pops from this.warnings, so the close action goes
    // once another source appended one.
    const displayedWarningClosable = this.warnings.length > 0
        && warnings[warnings.length - 1] === this.warnings[this.warnings.length - 1];

    return {
        backButton,
        errors,
        locale,
        items,
        icons,
        showSuccess,
        warnings,
        onWarningCloseClick: displayedWarningClosable ? this.handleWarningCloseClick : undefined,
    };
});
