import {action, computed, observable} from 'mobx';
import React from 'react';
import symfonyRouting from 'fos-jsrouting/router';
import {assertRequiredOptions, getRequiredOption} from '../../../services/optionValidator';
import Dialog from '../../../components/Dialog';
import {Requester} from '../../../services';
import {translate} from '../../../utils';
import Router from '../../../services/Router';
import {ResourceStore} from '../../../stores';
import AbstractFormToolbarAction from './AbstractFormToolbarAction';
import type {ResourceFormStore} from '../../../containers';
import type {FormView} from '../Form';

/**
 * @experimental We can not yet give BC Promise for this new component in Sulu 2.6.
 */
export default class ReloadFormStoreToolbarAction extends AbstractFormToolbarAction {
    @observable loading = false;
    @observable showDialog = false;

    constructor(
        resourceFormStore: ResourceFormStore,
        form: FormView,
        router: Router,
        locales: Array<string> | null | undefined,
        options: {[key: string]: unknown},
        parentResourceStore: ResourceStore
    ) {
        super(
            resourceFormStore,
            form,
            router,
            locales,
            options,
            parentResourceStore
        );

        assertRequiredOptions(options, ['icon', 'route', 'dialogKey', 'dialogTitle', 'dialogDescription']);
    }

    @computed get label() {
        return getRequiredOption(this.options, 'label', 'string');
    }

    @computed get icon() {
        return getRequiredOption(this.options, 'icon', 'string');
    }

    @computed get dialogCancelText() {
        return getRequiredOption(this.options, 'dialogCancelText', 'string');
    }

    @computed get dialogOkText() {
        return getRequiredOption(this.options, 'dialogOkText', 'string');
    }

    @computed get dialogKey() {
        return getRequiredOption(this.options, 'dialogKey', 'string');
    }

    @computed get dialogTitle() {
        return getRequiredOption(this.options, 'dialogTitle', 'string');
    }

    @computed get dialogDescription() {
        return getRequiredOption(this.options, 'dialogDescription', 'string');
    }

    getToolbarItemConfig() {
        return {
            type: 'button' as const,
            label: this.label,
            icon: this.icon,
            onClick: this.handleClick,
        };
    }

    @action handleClick = async() => {
        this.openDialog();
    };

    handleOnConfirm = () => {
        this.fetchData();
    };

    @action fetchData = async() => {
        const {
            locale,
            data: {
                id,
            },
        } = this.resourceFormStore;

        this.loading = true;

        const url = symfonyRouting.generate(this.options.route as string, {
            id,
            locale: locale?.get(),
            ...(this.options.routeParams || {}),
        });
        Requester.post(url).then(action(() => {
            this.form.showSuccessSnackbar();
            this.resourceFormStore.resourceStore.load();
            this.loading = false;
            this.closeDialog();
        })).catch(action(async(error) => {
            this.closeDialog();
            this.loading = false;

            const data = await error.json();
            this.setError(data.messageKey);
        }));
    };

    @action setError = (messageKey: string) => {
        this.form.errors = [...this.form.errors, translate(messageKey)];
    };

    getNode() {
        return (
            <Dialog
                cancelText={this.dialogCancelText || translate('sulu_admin.cancel')}
                confirmLoading={this.loading}
                confirmText={this.dialogOkText || translate('sulu_admin.ok')}
                key={this.dialogKey}
                onCancel={this.handleDialogClose}
                onConfirm={this.handleOnConfirm}
                open={this.showDialog}
                title={this.dialogTitle}
            >
                {this.dialogDescription}
            </Dialog>
        );
    }

    handleDialogClose = () => {
        this.closeDialog();
    };

    @action closeDialog = () => {
        this.showDialog = false;
    };

    @action openDialog = () => {
        this.showDialog = true;
    };
}
