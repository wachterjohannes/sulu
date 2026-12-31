import React, {Fragment} from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendableGeneric} from '../../compat/extendable';
import ResourceListStore from '../../stores/ResourceListStore';
import Loader from '../../components/Loader';
import SingleSelect from '../../components/SingleSelect';
import {translate} from '../../utils/Translator';
import EditOverlay from './EditOverlay';
import type {ComponentProps, ReactElement} from 'react';

type Props<T> = {
    disabled: boolean,
    displayProperty: string,
    editable: boolean,
    idProperty: string,
    onChange: (value?: T | null | undefined) => void,
    overlayTitle?: string,
    requestParameters: Record<string, any>,
    resourceKey: string,
    value: T | null | undefined,
};

interface ResourceSingleSelectSelf {
    resourceListStore: ResourceListStore,
    showEditOverlay: boolean,
    readonly data: Array<Record<string, any>>,
    handleReset: () => void,
    handleEdit: () => void,
    handleEditOverlayClose: () => void,
}

const ResourceSingleSelect = extendableGeneric(function ResourceSingleSelect<T extends string | number>(
    props: Props<T>,
    ...[self]: Array<ResourceSingleSelectSelf>
) {
    const {disabled, displayProperty, editable, idProperty, onChange, overlayTitle, value} = props;

    if (self.resourceListStore.loading) {
        return <Loader size={30} />;
    }

    return (
        <Fragment>
            <SingleSelect disabled={disabled} onChange={onChange} value={value}>
                <SingleSelect.Action onClick={self.handleReset}>
                    {translate('sulu_admin.please_choose')}
                </SingleSelect.Action>
                {self.data.map((object, index) => ((
                    <SingleSelect.Option key={index} value={object[idProperty]}>
                        {object[displayProperty]}
                    </SingleSelect.Option>
                ) as ReactElement<ComponentProps<typeof SingleSelect.Option>>))}
                {editable && <SingleSelect.Divider />}
                {editable &&
                    <SingleSelect.Action onClick={self.handleEdit}>
                        {translate('sulu_admin.edit')}
                    </SingleSelect.Action>
                }
            </SingleSelect>
            {editable &&
                <EditOverlay
                    displayProperty={displayProperty}
                    idProperty={idProperty}
                    onClose={self.handleEditOverlayClose}
                    open={self.showEditOverlay}
                    resourceListStore={self.resourceListStore}
                    title={overlayTitle}
                />
            }
        </Fragment>
    );
}, {
    defaultProps: {
        disabled: false,
        editable: false,
        requestParameters: {},
    },
    setup(self) {
        self.handleReset = () => {
            const {onChange} = self.props;

            onChange(undefined);
        };

        self.handleEdit = action(() => {
            self.showEditOverlay = true;
        });

        self.handleEditOverlayClose = action(() => {
            self.showEditOverlay = false;
        });

        const {
            idProperty,
            resourceKey,
            requestParameters,
        } = self.props;

        // sending an empty limit to the server will disable pagination
        const parameters = {limit: '', ...requestParameters};

        self.resourceListStore = new ResourceListStore(resourceKey, parameters, idProperty);
    },
    methods: {
        showEditOverlay: false,

        get data(): Array<Record<string, any>> {
            const {displayProperty} = this.props;
            return this.resourceListStore.data.concat()
                .sort((data1, data2) => data1[displayProperty] < data2[displayProperty] ? -1 : 1);
        },
    },
});

decorate(ResourceSingleSelect, {
    showEditOverlay: observable,
    data: computed,
});

export default ResourceSingleSelect;
