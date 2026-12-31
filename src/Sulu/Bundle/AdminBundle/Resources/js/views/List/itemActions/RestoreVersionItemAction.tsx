import React from 'react';
import {action, observable, toJS} from 'mobx';
import {getOption, getRequiredOption} from '../../../services/optionValidator';
import {AbstractListItemAction} from '../../../views';
import {Dialog} from '../../../components';
import {translate} from '../../../utils/Translator';
import {ResourceRequester} from '../../../services';
import type {ItemActionConfig} from '../../../containers/List/types';
import type {ReactNode} from 'react';

export default class RestoreVersionItemAction extends AbstractListItemAction {
    @observable versionToBeRestored: number | null | undefined = undefined;
    @observable restoring: boolean = false;

    @action handleRestoreClick = (version: number) => {
        this.versionToBeRestored = version;
    };

    @action handleDialogCancel = () => {
        this.versionToBeRestored = undefined;
    };

    @action handleDialogConfirm = () => {
        const successView = getRequiredOption(this.options, 'success_view', 'string');
        const idRouterAttribute = getOption(this.options, 'id_router_attribute', 'string') ?? 'id';
        const routerAttributesToSuccessView
            = getOption(this.options, 'router_attributes_to_success_view', 'array') ?? [];

        const {[idRouterAttribute]: id, locale, webspace} = this.router.attributes;

        const successViewAttributes: Record<string, any> = {[idRouterAttribute]: id, locale, webspace};
        toJS(routerAttributesToSuccessView).forEach((attribute) => {
            successViewAttributes[attribute] = this.router.attributes[attribute];
        });

        this.restoring = true;
        ResourceRequester
            .post(this.listStore.resourceKey, {}, {
                action: 'restore',
                version: this.versionToBeRestored,
                id,
                locale,
                webspace,
            })
            .then(action(() => {
                this.restoring = false;
                this.versionToBeRestored = undefined;

                this.router.navigate(successView, successViewAttributes);
            }));
    };

    getItemActionConfig(item?: Record<string, any> | null | undefined): ItemActionConfig {
        return {
            icon: 'su-process',
            onClick: item?.version ? () => this.handleRestoreClick(item.version) : undefined,
            disabled: !item?.version,
        };
    }

    getNode(): ReactNode {
        return (
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmLoading={this.restoring}
                confirmText={translate('sulu_admin.ok')}
                key="restore_version"
                onCancel={this.handleDialogCancel}
                onConfirm={this.handleDialogConfirm}
                open={!!this.versionToBeRestored}
                title={translate('sulu_page.restore_version')}
            >
                {translate('sulu_page.restore_version_text')}
            </Dialog>
        );
    }
}
