import {action, computed, observable} from 'mobx';
import {getRequiredOption} from '../../../services/optionValidator';
import ResourceRequester from '../../../services/ResourceRequester';
import AbstractFormToolbarAction from './AbstractFormToolbarAction';

export default class TogglerToolbarAction extends AbstractFormToolbarAction {
    @observable loading: boolean = false;

    @computed get property() {
        return getRequiredOption(this.options, 'property', 'string');
    }

    @computed get label() {
        return getRequiredOption(this.options, 'label', 'string');
    }

    @computed get activateAction() {
        return getRequiredOption(this.options, 'activate', 'string');
    }

    @computed get deactivateAction() {
        return getRequiredOption(this.options, 'deactivate', 'string');
    }

    @computed get isActive() {
        return this.resourceFormStore.data[this.property];
    }

    getToolbarItemConfig() {
        if (this.resourceFormStore.loading || !this.resourceFormStore.data.id) {
            return null;
        }

        return {
            type: 'toggler' as const,
            onClick: this.handleTogglerClick,
            label: this.label,
            loading: this.loading,
            value: this.isActive,
        };
    }

    @action handleTogglerClick = () => {
        const {
            resourceKey,
            locale,
            data: {
                id,
            },
        } = this.resourceFormStore;

        this.loading = true;
        ResourceRequester.post(
            resourceKey,
            undefined,
            {
                action: this.isActive ? this.deactivateAction : this.activateAction,
                locale,
                id,
            }
        ).then(action((response) => {
            this.resourceFormStore.change(this.property, response[this.property], {isServerValue: true});
            this.loading = false;
            this.form.showSuccessSnackbar();
        })).catch(action((error) => {
            this.form.errors.push(error);
            this.loading = false;
        }));
    };
}
