import React from 'react';
import {action, decorate, observable} from 'mobx';
import equals from 'fast-deep-equal';
import {extendableGeneric} from '../../compat/extendable';
import MultiSelectComponent from '../../components/MultiSelect';
import ResourceListStore from '../../stores/ResourceListStore';
import Loader from '../../components/Loader';
import type {ComponentProps, ReactElement} from 'react';

type Props<T extends string | number> = {
    allSelectedText?: string,
    disabled: boolean,
    displayProperty: string,
    idProperty: string,
    noneSelectedText?: string,
    onChange: (values: Array<T>, valueObjects?: Array<Record<string, any>>) => void,
    onClose?: () => void,
    requestParameters: Record<string, any>,
    resourceKey: string,
    values: Array<T>,
};

interface ResourceMultiSelectSelf<T extends string | number> {
    resourceListStore: ResourceListStore,
    createResourceListStore: () => void,
    handleChange: (values: Array<T>) => void,
}

const ResourceMultiSelect = extendableGeneric(function ResourceMultiSelect<T extends string | number>(
    props: Props<T>,
    ...[self]: Array<ResourceMultiSelectSelf<T>>
) {
    const {
        allSelectedText,
        disabled,
        displayProperty,
        idProperty,
        noneSelectedText,
        onClose,
        values,
    } = props;

    if (self.resourceListStore.loading || !self.resourceListStore.data) {
        return <Loader size={30} />;
    }

    return (
        <MultiSelectComponent
            allSelectedText={allSelectedText}
            disabled={disabled}
            noneSelectedText={noneSelectedText}
            onChange={self.handleChange}
            onClose={onClose}
            values={values}
        >
            {self.resourceListStore.data.map((object, index) => ((
                <MultiSelectComponent.Option key={index} value={object[idProperty]}>
                    {object[displayProperty]}
                </MultiSelectComponent.Option>
            ) as ReactElement<ComponentProps<typeof MultiSelectComponent.Option>>))}
        </MultiSelectComponent>
    );
}, {
    defaultProps: {
        disabled: false,
        idProperty: 'id',
        requestParameters: {},
        values: [],
    },
    setup(self) {
        self.createResourceListStore = action(() => {
            const {
                idProperty,
                resourceKey,
                requestParameters,
            } = self.props;

            // sending an empty limit to the server will disable pagination
            const parameters = {limit: '', ...requestParameters};

            self.resourceListStore = new ResourceListStore(resourceKey, parameters, idProperty);
        });

        self.handleChange = (values) => {
            const {
                onChange,
                idProperty,
            } = self.props;

            const valueObjects = self.resourceListStore.data.filter((dataValue) => {
                return values.includes(dataValue[idProperty]);
            });

            onChange(values, valueObjects);
        };

        self.createResourceListStore();
    },
    methods: {
        resourceListStore: undefined,

        componentDidUpdate(prevProps: Props<any>) {
            const {
                resourceKey,
                requestParameters,
            } = this.props;

            if (!equals(prevProps.requestParameters, requestParameters) || prevProps.resourceKey !== resourceKey) {
                this.createResourceListStore();
            }
        },
    },
});

decorate(ResourceMultiSelect, {
    resourceListStore: observable,
});

export default ResourceMultiSelect;
