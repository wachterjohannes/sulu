import {computed, toJS} from 'mobx';
import ResourceStore from '../../../stores/ResourceStore';
import {ResourceFormStore, FormInspector, conditionDataProviderRegistry} from '../../../containers/Form';
import Router from '../../../services/Router';
import type {ToolbarItemConfig} from '../../../containers/Toolbar/types';
import type {ReactNode} from 'react';
import type {FormView} from '../Form';

export default class AbstractFormToolbarAction {
    resourceFormStore: ResourceFormStore;
    formInspector: FormInspector;
    form: FormView;
    router: Router;
    locales: Array<string> | null | undefined;
    options: {[key: string]: unknown};
    parentResourceStore: ResourceStore;

    @computed get conditionData() {
        const data = this.resourceFormStore.data;
        const formInspector = this.formInspector;

        return conditionDataProviderRegistry.getAll().reduce(
            function(data, conditionDataProvider) {
                return {...data, ...conditionDataProvider(data, undefined, formInspector)};
            },
            {...toJS(data)}
        );
    }

    constructor(
        resourceFormStore: ResourceFormStore,
        form: FormView,
        router: Router,
        locales: Array<string> | null | undefined,
        options: {[key: string]: unknown},
        parentResourceStore: ResourceStore
    ) {
        this.resourceFormStore = resourceFormStore;
        this.formInspector = new FormInspector(this.resourceFormStore);
        this.form = form;
        this.router = router;
        this.locales = locales;
        this.options = options;
        this.parentResourceStore = parentResourceStore;
    }

    setLocales(locales: Array<string>) {
        this.locales = locales;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    getNode(index?: number | null | undefined): ReactNode {
        return null;
    }

    getToolbarItemConfig(): ToolbarItemConfig<any> | null | undefined {
        throw new Error('The getToolbarItemConfig method must be implemented by the sub class!');
    }

    destroy() {

    }
}
