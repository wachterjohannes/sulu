import React, {Fragment} from 'react';
import {action, computed, decorate, observable, toJS} from 'mobx';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils/Translator';
import {ResourceFormStore, resourceFormStoreFactory} from '../../containers/Form';
import FormOverlay from '../../containers/FormOverlay';
import ResourceStore from '../../stores/ResourceStore';
import List from '../List';
import type {ViewProps} from '../../containers/ViewRenderer';
import type {IObservableValue} from 'mobx';
import type {ComponentRef} from 'react';

type Props = ViewProps & {
    locales?: Array<string>,
    resourceStore?: ResourceStore,
};

interface FormOverlayListSelf {
    locale: IObservableValue<string>,
    listRef: ComponentRef<typeof List> | null | undefined,
    formStore: ResourceFormStore | null | undefined,
    readonly locales: Array<string> | undefined,
    handleItemAdd: () => void,
    handleItemClick: (itemId: string | number) => void,
    handleFormOverlayConfirm: () => void,
    handleFormOverlayClose: () => void,
    createFormOverlay: (itemId?: string | null | undefined | number) => void,
    destroyFormStore: () => void,
    buildFormStoreOptions(
        requestParameters: Record<string, any>,
        attributes: Record<string, any>,
        routerAttributesToFormRequest: {[key: string | number]: string},
        resourceStorePropertiesToFormRequest: {[key: string | number]: string}
    ): Record<string, any>,
    buildFormStoreMetadataOptions(
        metadataRequestParameters: Record<string, any>,
        attributes: Record<string, any>,
        routerAttributesToFormMetadata: {[key: string | number]: string}
    ): Record<string, any>,
    setListRef: (listRef?: ComponentRef<typeof List> | null | undefined) => void,
}

const FormOverlayList = extendable(function FormOverlayList(props: Props, self: FormOverlayListSelf) {
    const {
        formStore,
    } = self;
    const {
        router: {
            route: {
                options: {
                    addOverlayTitle,
                    editOverlayTitle,
                    formKey,
                    overlaySize,
                },
            },
        },
    } = props;

    const overlayTitle = formStore && formStore.id
        ? translate(editOverlayTitle || 'sulu_admin.edit')
        : translate(addOverlayTitle || 'sulu_admin.create');

    return (
        <Fragment>
            <List
                {...props}
                locale={self.locale}
                onItemAdd={formKey && self.handleItemAdd}
                onItemClick={formKey && self.handleItemClick}
                ref={self.setListRef}
            />
            {!!formStore && (
                <FormOverlay
                    confirmDisabled={!formStore.dirty}
                    confirmText={translate('sulu_admin.save')}
                    formStore={formStore}
                    locales={self.locales}
                    onClose={self.handleFormOverlayClose}
                    onConfirm={self.handleFormOverlayConfirm}
                    open={!!formStore}
                    router={props.router}
                    size={overlaySize ? overlaySize : 'small'}
                    title={overlayTitle}
                />
            )}
        </Fragment>
    );
}, {
    setup(self) {
        self.locale = observable.box<string>() as IObservableValue<string>;

        self.handleItemAdd = () => {
            self.createFormOverlay(undefined);
        };

        self.handleItemClick = (itemId: string | number) => {
            self.createFormOverlay(itemId);
        };

        self.handleFormOverlayConfirm = () => {
            self.destroyFormStore();
            if (self.listRef) {
                self.listRef.reload();
            }
        };

        self.handleFormOverlayClose = () => {
            self.destroyFormStore();
        };

        self.createFormOverlay = action((itemId?: string | null | undefined | number) => {
            const {
                router: {
                    attributes,
                    route: {
                        options: {
                            requestParameters = {},
                            formKey,
                            resourceKey,
                            routerAttributesToFormRequest = {},
                            resourceStorePropertiesToFormRequest = {},
                            routerAttributesToFormMetadata = {},
                            metadataRequestParameters = {},
                        },
                    },
                },
            } = self.props;

            if (self.formStore) {
                self.formStore.destroy();
            }

            const observableOptions: {locale?: IObservableValue<string>} = {};
            if (self.locale.get()) {
                observableOptions.locale = self.locale;
            }

            const formStoreOptions = self.buildFormStoreOptions(
                requestParameters,
                attributes,
                routerAttributesToFormRequest,
                resourceStorePropertiesToFormRequest
            );

            const formStoreMetadataOptions = self.buildFormStoreMetadataOptions(
                metadataRequestParameters,
                attributes,
                routerAttributesToFormMetadata
            );

            const resourceStore = new ResourceStore(resourceKey, itemId, observableOptions, formStoreOptions);
            self.formStore = resourceFormStoreFactory.createFromResourceStore(
                resourceStore,
                formKey,
                formStoreOptions,
                formStoreMetadataOptions
            );
        });

        self.destroyFormStore = action(() => {
            if (self.formStore) {
                self.formStore.destroy();
                self.formStore = undefined;
            }
        });

        self.setListRef = (listRef?: ComponentRef<typeof List> | null | undefined) => {
            self.listRef = listRef;
        };
    },
    methods: {
        formStore: undefined,

        get locales(): Array<string> | undefined {
            const {
                locales: propsLocales,
                router: {
                    route: {
                        options: {
                            locales: routeLocales,
                        },
                    },
                },
            } = this.props;

            return routeLocales ? routeLocales : propsLocales;
        },

        buildFormStoreOptions(
            requestParameters: Record<string, any>,
            attributes: Record<string, any>,
            routerAttributesToFormRequest: {[key: string | number]: string},
            resourceStorePropertiesToFormRequest: {[key: string | number]: string}
        ) {
            const formStoreOptions = requestParameters ? requestParameters : {};

            routerAttributesToFormRequest = toJS(routerAttributesToFormRequest);
            Object.keys(routerAttributesToFormRequest).forEach((key) => {
                const formOptionKey = routerAttributesToFormRequest[key];
                const attributeName = isNaN(Number(key)) ? key : routerAttributesToFormRequest[key];

                formStoreOptions[formOptionKey] = attributes[attributeName];
            });

            resourceStorePropertiesToFormRequest = toJS(resourceStorePropertiesToFormRequest);

            Object.keys(resourceStorePropertiesToFormRequest).forEach((key) => {
                const formOptionKey = resourceStorePropertiesToFormRequest[key];
                const attributeName = isNaN(Number(key)) ? key : resourceStorePropertiesToFormRequest[key];

                if (!this.props.resourceStore) {
                    return;
                }

                formStoreOptions[formOptionKey] = this.props.resourceStore.data[attributeName];
            });

            return formStoreOptions;
        },

        buildFormStoreMetadataOptions(
            metadataRequestParameters: Record<string, any>,
            attributes: Record<string, any>,
            routerAttributesToFormMetadata: {[key: string | number]: string}
        ) {
            const metadataOptions = metadataRequestParameters ? metadataRequestParameters : {};

            Object.keys(toJS(routerAttributesToFormMetadata)).forEach((key) => {
                const metadataOptionKey = routerAttributesToFormMetadata[key];
                const attributeName = isNaN(Number(key)) ? key : toJS(routerAttributesToFormMetadata[key]);

                metadataOptions[metadataOptionKey] = attributes[attributeName];
            });

            return metadataOptions;
        },

        componentWillUnmount() {
            this.destroyFormStore();
        },
    },
    statics: {
        getDerivedRouteAttributes: List.getDerivedRouteAttributes,
    },
});

decorate(FormOverlayList, {
    formStore: observable,
    locales: computed.struct,
});

export default FormOverlayList;
