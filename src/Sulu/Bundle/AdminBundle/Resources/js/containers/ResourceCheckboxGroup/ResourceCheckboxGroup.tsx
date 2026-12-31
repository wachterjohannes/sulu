import React from 'react';
import {action, decorate, observable} from 'mobx';
import equals from 'fast-deep-equal';
import {extendableGeneric} from '../../compat/extendable';
import Checkbox, {CheckboxGroup} from '../../components/Checkbox';
import ResourceListStore from '../../stores/ResourceListStore';
import Loader from '../../components/Loader';

type Props<T extends string | number> = {
    disabled: boolean,
    displayProperty: string,
    idProperty: string,
    onChange: (values: Array<T>, valueObjects?: Array<Record<string, any>>) => void,
    requestParameters: Record<string, any>,
    resourceKey: string,
    values: Array<T>,
};

interface ResourceCheckboxGroupSelf<T extends string | number> {
    resourceListStore: ResourceListStore,
    createResourceListStore: () => void,
    handleChange: (values: Array<T>) => void,
}

const ResourceCheckboxGroup = extendableGeneric(function ResourceCheckboxGroup<T extends string | number>(
    props: Props<T>,
    ...[self]: Array<ResourceCheckboxGroupSelf<T>>
) {
    const {
        disabled,
        displayProperty,
        idProperty,
        values,
    } = props;

    if (self.resourceListStore.loading || !self.resourceListStore.data) {
        return <Loader size={30} />;
    }

    return (
        <CheckboxGroup
            disabled={disabled}
            onChange={self.handleChange}
            values={values}
        >
            {self.resourceListStore.data.map((object, index) => (
                <Checkbox key={index} value={object[idProperty]}>
                    {object[displayProperty]}
                </Checkbox>
            ))}
        </CheckboxGroup>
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
                resourceKey,
                requestParameters,
            } = self.props;

            self.resourceListStore = new ResourceListStore(resourceKey, requestParameters);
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

decorate(ResourceCheckboxGroup, {
    resourceListStore: observable,
});

export default ResourceCheckboxGroup;
