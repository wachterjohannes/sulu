import React, {Fragment} from 'react';
import {action, comparer, decorate, observable, reaction, toJS} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import Requester from 'sulu-admin-bundle/services/Requester';
import {translate} from 'sulu-admin-bundle/utils/Translator';
import Button from 'sulu-admin-bundle/components/Button';
import userStore from 'sulu-admin-bundle/stores/userStore';
import ResourceLocatorHistory from '../../../containers/ResourceLocatorHistory';
import ResourceLocatorOpenUrl from '../../../containers/ResourceLocatorOpenUrl';
import ResourceLocatorComponent from '../../../components/ResourceLocator';
import resourceLocatorStyles from './resourceLocator.scss';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';

const PART_TAG = 'sulu.rlp.part';

const HOMEPAGE_RESOURCE_LOCATOR = '/';

type Self = {
    inputChanged: boolean,
    inputChangedSinceRefresh: boolean,
    partsChangedSinceRefresh: boolean,
    partsChangeDisposer: (() => unknown) | null | undefined,
    finishHandlerDisposer: (() => unknown) | null | undefined,
    get parts(): {[key: string]: unknown},
    get enableAutoGeneration(): boolean,
    get enableRefreshButton(): boolean,
    get nothingPublished(): boolean,
    get webspaces(): Array<string>,
    refreshResourceLocator: () => void,
    handleInputBlur: () => void,
    handleInputChange: (value?: string | null | undefined) => void,
    handleRefreshButtonClick: () => void,
};

const ResourceLocator = extendable(function ResourceLocator(
    props: FieldTypeProps<string | null | undefined>,
    self: Self
) {
    const {
        fieldTypeOptions: {
            historyResourceKey,
            defaultMode,
            options = {},
            routeUrl,
        },
        schemaOptions: {
            mode: {
                value: mode,
            } = {},
        } = {},
    } = props;

    if (historyResourceKey && typeof historyResourceKey !== 'string') {
        throw new Error('The "historyResourceKey" field type option must be set to a string!');
    }

    if (typeof options !== 'object') {
        throw new Error('The "options" field type must be an object if given!');
    }

    const {
        dataPath,
        disabled,
        formInspector,
        value,
    } = props;

    if (value === HOMEPAGE_RESOURCE_LOCATOR) {
        return '/';
    }

    const resourceLocatorMode = mode ? mode : defaultMode;

    if (typeof resourceLocatorMode !== 'string') {
        throw new Error('The "mode" schema option or the "defaultMode" field type option must be a string!');
    }

    return (
        <Fragment>
            <ResourceLocatorComponent
                disabled={!!disabled}
                id={dataPath}
                locale={formInspector.locale ? formInspector.locale : observable.box(userStore.contentLocale)}
                mode={resourceLocatorMode}
                onBlur={self.handleInputBlur}
                onChange={self.handleInputChange}
                value={value}
            />
            <div className={resourceLocatorStyles.buttonsContainer}>
                <Button
                    className={resourceLocatorStyles.refreshButton}
                    disabled={!self.enableRefreshButton}
                    icon="su-sync"
                    onClick={self.handleRefreshButtonClick}
                    skin="link"
                >
                    {translate('sulu_admin.refresh_url')}
                </Button>
                { historyResourceKey
                    ? <ResourceLocatorHistory
                        disabled={!formInspector.id}
                        options={{
                            locale: formInspector.locale ? formInspector.locale.get() : userStore.contentLocale,
                            resourceKey: formInspector.resourceKey,
                            resourceId: formInspector.id,
                            webspace: formInspector.options.webspace,
                            ...options,
                        }}
                        resourceKey={historyResourceKey}
                    />
                    : null
                }
                {routeUrl
                    ? <ResourceLocatorOpenUrl
                        className={resourceLocatorStyles.openUrlButton}
                        disabled={self.nothingPublished}
                        locale={formInspector.locale ? formInspector.locale.get() : userStore.contentLocale}
                        resourceId={formInspector.id}
                        resourceKey={formInspector.resourceKey}
                        url={routeUrl as string}
                        webspaces={self.webspaces}
                    />
                    : null
                }
            </div>
        </Fragment>
    );
}, {
    setup(self) {
        self.refreshResourceLocator = action(() => {
            const {
                fieldTypeOptions: {
                    generationUrl,
                    resourceStorePropertiesToRequest = {},
                    requestParameters = {},
                },
                formInspector,
                onChange,
                schemaOptions: {
                    route_schema: {
                        value: routeSchema,
                    } = {},
                } = {},
            } = self.props;

            const requestOptions = {...formInspector.options};

            Object.entries(requestParameters).forEach(([parameterName, parameterValue]) => {
                requestOptions[parameterName] = parameterValue;
            });

            const propertiesToRequest = resourceStorePropertiesToRequest as Record<string, string>;
            Object.entries(propertiesToRequest).forEach(([propertyName, parameterName]) => {
                const propertyValue = toJS(formInspector.getValueByPath('/' + propertyName));
                if (propertyValue !== undefined) {
                    requestOptions[parameterName] = propertyValue;
                }
            });

            self.inputChangedSinceRefresh = false;
            self.partsChangedSinceRefresh = false;

            Requester.post(
                generationUrl,
                {
                    parts: self.parts,
                    resourceKey: formInspector.resourceKey,
                    locale: formInspector.locale ? formInspector.locale.get() : userStore.contentLocale,
                    resourceId: formInspector.id,
                    routeSchema,
                    ...requestOptions,
                }
            ).then(action((response) => {
                onChange(response.resourceLocator);
            }));
        });

        self.handleInputBlur = () => {
            const {onFinish} = self.props;
            onFinish();
        };

        self.handleInputChange = action((value) => {
            const {onChange} = self.props;

            self.inputChanged = true;
            self.inputChangedSinceRefresh = true;

            onChange(value);
        });

        self.handleRefreshButtonClick = () => {
            self.refreshResourceLocator();
        };

        const {
            fieldTypeOptions: {
                generationUrl,
            },
            formInspector,
            value,
        } = self.props;

        if (value === HOMEPAGE_RESOURCE_LOCATOR) {
            return;
        }

        if (!generationUrl) {
            return;
        }

        if (typeof generationUrl !== 'string') {
            throw new Error('The "generationUrl" fieldTypeOption must be a string!');
        }

        self.partsChangeDisposer = reaction(
            () => (self.parts),
            action(() => {
                self.partsChangedSinceRefresh = true;
            }),
            {equals: comparer.structural}
        );

        self.finishHandlerDisposer = formInspector.addFinishFieldHandler(
            action((finishedFieldDataPath, finishedFieldSchemaPath) => {
                const {tags: finishedFieldTags} = formInspector.getSchemaEntryByPath(finishedFieldSchemaPath) || {};

                if (!finishedFieldTags || !finishedFieldTags.some((tag) => tag.name === PART_TAG)) {
                    return;
                }

                if (self.enableAutoGeneration) {
                    self.refreshResourceLocator();
                }
            })
        );

        if (self.enableAutoGeneration && self.props.formInspector.formStore?.dirty) {
            self.refreshResourceLocator();
        }
    },
    methods: {
        inputChanged: false,
        inputChangedSinceRefresh: false,
        partsChangedSinceRefresh: false,

        get parts(): {[key: string]: unknown} {
            const {
                formInspector,
            } = this.props;

            const partEntries = formInspector.getPathsByTag(PART_TAG)
                .map((path: string): [string, unknown] => [path, formInspector.getValueByPath(path)])
                .filter(([, value]) => !!value)
                .map(([path, value]): [string, unknown] => {
                    // path is a jsonpointer but the api controller requires property names
                    if (path.startsWith('/')) {
                        return [path.substr(1), value];
                    }

                    return [path, value];
                });

            return Object.fromEntries(partEntries);
        },

        get enableAutoGeneration(): boolean {
            const {
                disabled,
                value,
                formInspector: {
                    id,
                },
            } = this.props;

            return (!id || !value) && !disabled && !this.inputChanged && Object.keys(this.parts).length > 0;
        },

        get enableRefreshButton(): boolean {
            if (this.enableAutoGeneration) {
                return false;
            }

            return (this.inputChangedSinceRefresh || this.partsChangedSinceRefresh)
                && Object.keys(this.parts).length > 0;
        },

        get nothingPublished(): boolean {
            const {formInspector} = this.props;

            // content with a workflow has a published date as soon as a live version exists, even with newer draft
            // changes
            return formInspector.getValueByPath('/workflowPlace') !== undefined
                && !formInspector.getValueByPath('/published');
        },

        get webspaces(): Array<string> {
            const {formInspector} = this.props;

            const webspace = formInspector.options.webspace;
            if (webspace) {
                return [webspace];
            }

            // contents without a webspace option (e.g. articles) define their webspaces in the form data
            const webspaces = [
                formInspector.getValueByPath('/mainWebspace'),
                ...(toJS(formInspector.getValueByPath('/additionalWebspaces')) as Array<string> | undefined || []),
            ] as Array<string>;

            return webspaces.filter((webspace, index) => webspace && webspaces.indexOf(webspace) === index);
        },

        componentWillUnmount() {
            if (this.partsChangeDisposer) {
                this.partsChangeDisposer();
            }
            if (this.finishHandlerDisposer) {
                this.finishHandlerDisposer();
            }
        },
    },
});

decorate(ResourceLocator, {
    inputChanged: observable,
    inputChangedSinceRefresh: observable,
    partsChangedSinceRefresh: observable,
});

export default ResourceLocator;
