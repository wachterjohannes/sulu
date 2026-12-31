import React, {Fragment} from 'react';
import {action, computed, observable} from 'mobx';
import jexl from 'jexl';
import {assertOptionType, getOption, replaceDeprecatedOption} from '../../../services/optionValidator';
import Dialog from '../../../components/Dialog';
import DeleteDependantResourcesDialog from '../../../containers/DeleteDependantResourcesDialog';
import DeleteReferencedResourceDialog from '../../../containers/DeleteReferencedResourceDialog';
import {translate} from '../../../utils';
import {ResourceFormStore} from '../../../containers/Form';
import Router from '../../../services/Router';
import ResourceStore from '../../../stores/ResourceStore';
import {ERROR_CODE_DEPENDANT_RESOURCES_FOUND, ERROR_CODE_REFERENCING_RESOURCES_FOUND} from '../../../constants';
import AbstractFormToolbarAction from './AbstractFormToolbarAction';
import type {DependantResourcesData, ReferencingResourcesData} from '../../../types';
import type {FormView} from '../Form';

export default class DeleteToolbarAction extends AbstractFormToolbarAction {
    @observable showDialog: boolean = false;
    @observable referencingResourcesData: ReferencingResourcesData | null | undefined = undefined;
    @observable dependantResourcesData: DependantResourcesData | null | undefined = undefined;

    @computed get allowConflictDeletion(): boolean {
        const {allow_conflict_deletion: allowConflictDeletion = true} = this.options;

        return !!allowConflictDeletion;
    }

    @observable deleteLocale: boolean = false;

    constructor(
        resourceFormStore: ResourceFormStore,
        form: FormView,
        router: Router,
        locales: Array<string> | null | undefined,
        options: {[key: string]: unknown},
        parentResourceStore: ResourceStore
    ) {
        const deleteLocaleOption = getOption(options, 'delete_locale', 'boolean');

        replaceDeprecatedOption(options, 'display_condition', 'visible_condition');

        super(resourceFormStore, form, router, locales, options, parentResourceStore);

        this.deleteLocale = !!deleteLocaleOption;
    }

    handleDeleteReferencedResourcesDialogCancel = () => {
        this.closeDeleteReferencedResourceDialog();
    };

    @action handleDeleteReferencedResourcesDialogConfirm = () => {
        this.delete(true);
    };

    @action closeDeleteReferencedResourceDialog = () => {
        this.referencingResourcesData = undefined;
    };

    renderDeleteReferencedResourceDialog() {
        if (!this.referencingResourcesData) {
            return null;
        }

        return (
            <DeleteReferencedResourceDialog
                allowDeletion={this.allowConflictDeletion}
                confirmLoading={this.resourceFormStore.deleting}
                onCancel={this.handleDeleteReferencedResourcesDialogCancel}
                onConfirm={this.handleDeleteReferencedResourcesDialogConfirm}
                referencingResourcesData={this.referencingResourcesData}
            />
        );
    }

    handleDeleteDependantResourcesDialogFinish = () => {
        this.delete();
    };

    handleDeleteDependantResourcesDialogCancel = () => {
        this.closeDeleteDependantResourcesDialog();
    };

    @action closeDeleteDependantResourcesDialog = () => {
        this.dependantResourcesData = undefined;
    };

    @computed get deleteDependantResourcesDialogRequestOptions() {
        const {locale, options: resourceFormStoreOptions = {}} = this.resourceFormStore;

        const options = resourceFormStoreOptions;

        if (locale) {
            options.locale = locale.get();
        }

        return options;
    }

    renderDeleteDependantResourcesDialog() {
        if (!this.dependantResourcesData) {
            return null;
        }

        return (
            <DeleteDependantResourcesDialog
                dependantResourcesData={this.dependantResourcesData}
                onCancel={this.handleDeleteDependantResourcesDialogCancel}
                onFinish={this.handleDeleteDependantResourcesDialogFinish}
                requestOptions={this.deleteDependantResourcesDialogRequestOptions}
            />
        );
    }

    handleDialogCancel = () => {
        this.closeDialog();
    };

    @action handleDialogConfirm = () => {
        this.delete();
    };

    @action closeDialog = () => {
        this.showDialog = false;
    };

    renderDialog() {
        const postfix = this.deleteLocale ? '_locale' : '';

        return (
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmLoading={this.resourceFormStore.deleting}
                confirmText={translate('sulu_admin.ok')}
                onCancel={this.handleDialogCancel}
                onConfirm={this.handleDialogConfirm}
                open={this.showDialog}
                title={translate('sulu_admin.delete' + postfix + '_warning_title')}
            >
                {translate('sulu_admin.delete' + postfix + '_warning_text')}
            </Dialog>
        );
    }

    getNode() {
        return (
            <Fragment key="sulu_admin.delete">
                {this.renderDialog()}
                {this.renderDeleteReferencedResourceDialog()}
                {this.renderDeleteDependantResourcesDialog()}
            </Fragment>
        );
    }

    getToolbarItemConfig() {
        const {
            delete_locale: deleteLocaleOption = false,
            visible_condition: visibleCondition,
        } = this.options;

        const {id} = this.resourceFormStore;

        const visibleConditionFulfilled = !visibleCondition || jexl.evalSync(visibleCondition, this.conditionData);

        if (!visibleConditionFulfilled) {
            return;
        }

        const deleteLocale = !!deleteLocaleOption;
        const isOnlyOneContentLocale = jexl.evalSync(
            'contentLocales && contentLocales|length == 1',
            this.conditionData
        );

        return {
            disabled: !id || (deleteLocale && !!isOnlyOneContentLocale),
            icon: 'su-trash-alt',
            label: translate(deleteLocale ? 'sulu_admin.delete_locale' : 'sulu_admin.delete'),
            onClick: action(() => {
                this.deleteLocale = deleteLocale;
                this.showDialog = true;
            }),
            type: 'button' as const,
        };
    }

    navigateBack = () => {
        const {attributes, route} = this.router;
        const {backView} = route.options;
        const {locale} = this.resourceFormStore;

        const {router_attributes_to_back_view: routerAttributesToBackView} = this.options;

        const backViewAttributes: Record<string, unknown> = {locale: locale ? locale.get() : undefined};
        if (routerAttributesToBackView) {
            assertOptionType('router_attributes_to_back_view', routerAttributesToBackView, 'object');

            Object.keys(routerAttributesToBackView).forEach((key) => {
                const attributeKey = routerAttributesToBackView[key];
                const attributeName = isNaN(Number(key)) ? key : routerAttributesToBackView[key];

                if (typeof attributeKey !== 'string' || typeof attributeName !== 'string') {
                    throw new Error('The value of the "router_attributes_to_back_view" option must be a string!');
                }

                backViewAttributes[attributeKey] = attributes[attributeName];
            });
        }

        this.router.restore(backView, backViewAttributes);
    };

    @action delete = (force: boolean = false) => {
        const options: {[key: string]: any} = {deleteLocale: this.deleteLocale};

        if (force) {
            options.force = true;
        }

        return this.resourceFormStore
            .delete(options)
            .then(() => {
                this.closeDialog();
                this.closeDeleteDependantResourcesDialog();
                this.closeDeleteReferencedResourceDialog();

                this.navigateBack();
            })
            .catch(
                action((response) => {
                    response.json().then(
                        action((data) => {
                            this.closeDialog();
                            this.closeDeleteDependantResourcesDialog();
                            this.closeDeleteReferencedResourceDialog();

                            if (response.status === 409 && data.code === ERROR_CODE_DEPENDANT_RESOURCES_FOUND) {
                                this.dependantResourcesData = {
                                    dependantResourceBatches: data.dependantResourceBatches,
                                    dependantResourcesCount: data.dependantResourcesCount,
                                    detail: data.detail,
                                    title: data.title,
                                };

                                return;
                            }

                            if (response.status === 409 && data.code === ERROR_CODE_REFERENCING_RESOURCES_FOUND) {
                                this.referencingResourcesData = {
                                    resource: data.resource,
                                    referencingResources: data.referencingResources,
                                    referencingResourcesCount: data.referencingResourcesCount,
                                };

                                return;
                            }

                            const error =
                                data.detail || data.title || translate('sulu_admin.unexpected_delete_server_error');

                            if (error) {
                                this.form.errors.push(error);
                            }
                        })
                    );
                })
            );
    };
}
