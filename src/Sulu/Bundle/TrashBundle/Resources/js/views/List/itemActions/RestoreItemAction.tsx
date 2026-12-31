import React from 'react';
import {action, computed, observable} from 'mobx';
import {AbstractListItemAction} from 'sulu-admin-bundle/views';
import {Dialog} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import {ResourceRequester} from 'sulu-admin-bundle/services';
import jsonpointer from 'json-pointer';
import RestoreFormOverlay from '../../../containers/RestoreFormOverlay';
import type {RestoreConfiguration} from '../../../types';
import type {ReactNode} from 'react';
import type {ItemActionConfig} from 'sulu-admin-bundle/containers/List/types';

export default class RestoreItemAction extends AbstractListItemAction {
    static restoreConfigurationMapping: {[resourceKey: string]: RestoreConfiguration} = {};

    @observable idToBeRestored: string | null | undefined | number = undefined;
    @observable resourceKeyToBeRestored: string | null | undefined = undefined;
    @observable restoring: boolean = false;

    @computed get restoreConfiguration(): RestoreConfiguration | null | undefined {
        if (!this.resourceKeyToBeRestored) {
            return undefined;
        }

        return RestoreItemAction.restoreConfigurationMapping[this.resourceKeyToBeRestored] || undefined;
    }

    @action handleRestoreClick = (id: string | number, resourceKey?: string) => {
        this.idToBeRestored = id;
        this.resourceKeyToBeRestored = resourceKey;
    };

    @action handleCancel = () => {
        this.idToBeRestored = undefined;
        this.resourceKeyToBeRestored = undefined;
    };

    @action handleConfirm = (data: {[key: string]: any} = {}) => {
        this.restoring = true;

        ResourceRequester.post(this.listStore.resourceKey, data, {
            action: 'restore',
            id: this.idToBeRestored,
        })
            .then(action((response) => {
                const {view, resultToView, resultToViewName} = this.restoreConfiguration || {};
                const definiteResultToView = resultToView || {};

                this.restoring = false;
                this.idToBeRestored = undefined;
                this.resourceKeyToBeRestored = undefined;

                if (view) {
                    let resolvedView = view;

                    if (resultToViewName) {
                        Object.keys(resultToViewName).forEach((resultPath) => {
                            resolvedView = resolvedView.replace(
                                `{${resultToViewName[resultPath]}}`,
                                `${jsonpointer.get(response, '/' + resultPath)}`
                            );
                        });
                    }

                    this.router.navigate(
                        resolvedView,
                        Object.keys(definiteResultToView).reduce((parameters, resultPath) => {
                            parameters[definiteResultToView[resultPath]] = jsonpointer.get(response, '/' + resultPath);
                            return parameters;
                        }, {})
                    );
                } else {
                    this.listStore.reload();
                }
            }))
            .catch(action((response) => {
                this.restoring = false;
                this.idToBeRestored = undefined;
                this.resourceKeyToBeRestored = undefined;

                this.listStore.reload();

                response.json().then(action((error) => {
                    this.list.errors.push(error.detail || error.title || translate('sulu_trash.restore_error'));
                }));
            }));
    };

    getItemActionConfig(item?: Record<string, any> | null | undefined): ItemActionConfig {
        return {
            icon: 'su-process',
            onClick: item?.id ? () => this.handleRestoreClick(item.id, item?.resourceKey) : undefined,
            disabled: !item?.id,
        };
    }

    getNode(): ReactNode {
        return (
            <React.Fragment key="restore">
                <Dialog
                    cancelText={translate('sulu_admin.cancel')}
                    confirmLoading={this.restoring}
                    confirmText={translate('sulu_admin.ok')}
                    onCancel={this.handleCancel}
                    onConfirm={this.handleConfirm}
                    open={!!this.idToBeRestored && !this.restoreConfiguration?.form}
                    title={translate('sulu_trash.restore_element')}
                >
                    {translate('sulu_trash.restore_element_dialog_text')}
                </Dialog>
                <RestoreFormOverlay
                    confirmLoading={this.restoring}
                    formKey={this.restoreConfiguration?.form}
                    onClose={this.handleCancel}
                    onConfirm={this.handleConfirm}
                    open={!!this.idToBeRestored && !!this.restoreConfiguration?.form}
                    trashItemId={this.idToBeRestored}
                />
            </React.Fragment>
        );
    }
}
