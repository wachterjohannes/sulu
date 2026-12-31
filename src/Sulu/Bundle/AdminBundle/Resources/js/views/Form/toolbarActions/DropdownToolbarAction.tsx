import React, {Fragment} from 'react';
import {getRequiredOption} from '../../../services/optionValidator';
import {ResourceFormStore} from '../../../containers/Form';
import Router from '../../../services/Router';
import ResourceStore from '../../../stores/ResourceStore';
import formToolbarActionRegistry from '../registries/formToolbarActionRegistry';
import AbstractFormToolbarAction, {applyToolbarItemLock} from './AbstractFormToolbarAction';
import type {DropdownOption} from '../../../components/Toolbar/types';
import type {ButtonItemConfig, DropdownItemConfig} from '../../../containers/Toolbar/types';
import type {FormView} from '../Form';

export default class DropdownToolbarAction extends AbstractFormToolbarAction {
    toolbarActions: Array<AbstractFormToolbarAction> = [];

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

        this.toolbarActions = getRequiredOption(this.options, 'toolbarActions', 'array').map((toolbarAction) => {
            return new (formToolbarActionRegistry.get(getRequiredOption(toolbarAction, 'type', 'string')))(
                this.resourceFormStore,
                this.form,
                router,
                this.locales,
                getRequiredOption(toolbarAction, 'options', 'object'),
                parentResourceStore
            );
        });
    }

    getNode(index?: number | null | undefined) {
        return (
            <Fragment key={'sulu_admin.dropdown' + (index || '')}>
                {this.toolbarActions.map((toolbarAction, index) => toolbarAction.getNode(index))}
            </Fragment>
        );
    }

    /** Each child carries the lock itself, so a locked form can still expose the review actions here. */
    get enabledWhileLocked(): boolean {
        return true;
    }

    destroy() {
        this.toolbarActions.forEach((toolbarAction) => toolbarAction.destroy());
    }

    getToolbarItemConfig(): DropdownItemConfig | null | undefined {
        const label = getRequiredOption(this.options, 'label', 'string');
        const icon = getRequiredOption(this.options, 'icon', 'string');

        const locked = !!this.resourceFormStore.locked;

        const childToolbarItemConfigs = this.toolbarActions
            .map((toolbarAction) => applyToolbarItemLock(
                toolbarAction.getToolbarItemConfig(),
                locked && !toolbarAction.enabledWhileLocked
            ))
            .filter((toolbarItemConfig) => !!toolbarItemConfig);

        if (childToolbarItemConfigs.length === 0) {
            return undefined;
        }

        const options: Array<DropdownOption> = childToolbarItemConfigs.map((toolbarItemConfig) => {
            if ('options' in toolbarItemConfig && toolbarItemConfig.options) {
                throw new Error('This ToolbarAction only supports child ToolbarActions not being a dropdown');
            }

            const {disabled, label, onClick} = toolbarItemConfig as ButtonItemConfig;

            if (!label) {
                throw new Error('Child ToolbarActions must return a "label"');
            }

            if (!onClick) {
                throw new Error('Child ToolbarActions must return a "onClick" handler');
            }

            return {disabled, label, onClick};
        });

        const loading = childToolbarItemConfigs.some((toolbarItemConfig) => toolbarItemConfig.loading);

        return {
            type: 'dropdown' as const,
            label,
            icon,
            loading,
            options,
        };
    }
}
