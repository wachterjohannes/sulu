import React, {Fragment} from 'react';
import {observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {userStore} from 'sulu-admin-bundle/stores';
import {Grid} from 'sulu-admin-bundle/components';
import {SingleSelection} from 'sulu-admin-bundle/containers';
import {ResourceLocator} from 'sulu-route-bundle/containers';
import {translate} from 'sulu-admin-bundle/utils';
import type {IObservableValue} from 'mobx';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {PageTreeRouteValue} from '../../types';

type Props = FieldTypeProps<PageTreeRouteValue | null | undefined>;

type Self = {
    get locale(): IObservableValue<string>,
    get pageValue(): string | null | undefined,
    get suffixValue(): string | null | undefined,
    handlePageChange: (
        value?: string | null | undefined | number,
        page?: Record<string, any> | null | undefined
    ) => void,
    handleSuffixChange: (value?: string | null | undefined) => void,
    handleChange: (value?: PageTreeRouteValue | null | undefined) => void,
};

export default extendable(function PageTreeRoute({
    data,
    dataPath,
    defaultType,
    disabled,
    fieldTypeOptions,
    formInspector,
    onFinish,
    onSuccess,
    router,
    schemaOptions,
    schemaPath,
    types,
}: Props, self: Self) {
    return (
        <Fragment>
            <Grid>
                <Grid.Item colSpan={5}>
                    <SingleSelection
                        adapter="column_list"
                        disabled={!!disabled}
                        displayProperties={['url']}
                        emptyText={translate('sulu_page.no_page_selected')}
                        icon="su-document"
                        listKey="pages"
                        locale={self.locale}
                        onChange={self.handlePageChange}
                        overlayTitle={translate('sulu_page.single_selection_overlay_title')}
                        resourceKey="pages"
                        value={self.pageValue}
                    />
                </Grid.Item>

                <Grid.Item colSpan={7}>
                    <ResourceLocator
                        data={data}
                        dataPath={dataPath}
                        defaultType={defaultType}
                        disabled={disabled || !self.pageValue}
                        error={undefined}
                        fieldTypeOptions={{
                            historyResourceKey: 'route_histories',
                            defaultMode: 'tree_leaf_edit',
                            options: {
                                history: true,
                            },
                            requestParameters: {
                                parentId: self.pageValue,
                                parentKey: 'pages',
                                relative: true,
                            },
                            ...fieldTypeOptions,
                        }}
                        formInspector={formInspector}
                        key={self.pageValue ? self.pageValue : 'empty'}
                        label={undefined}
                        maxOccurs={1}
                        minOccurs={1}
                        onChange={self.handleSuffixChange}
                        onFinish={onFinish}
                        onSuccess={onSuccess}
                        router={router}
                        schemaOptions={schemaOptions}
                        schemaPath={schemaPath}
                        showAllErrors={false}
                        types={types}
                        value={self.suffixValue}
                    />
                </Grid.Item>
            </Grid>
        </Fragment>
    );
}, {
    setup(self) {
        self.handlePageChange = (value, page = {
            path: null,
        }) => {
            const uuid = (value && value.toString()) || undefined;
            const path = (page && page.url) || undefined;

            self.handleChange({
                ...self.props.value,
                page: {
                    uuid,
                    path,
                },
            });
        };

        self.handleSuffixChange = (value) => {
            self.handleChange({
                ...self.props.value,
                suffix: value,
            });
        };

        self.handleChange = (value) => {
            const {onChange, onFinish} = self.props;

            onChange(value);
            onFinish();
        };
    },
    methods: {
        get locale(): IObservableValue<string> {
            const {formInspector} = this.props;

            return formInspector.locale ? formInspector.locale : observable.box(userStore.contentLocale);
        },

        get pageValue(): string | null | undefined {
            const {value} = this.props;

            if (value && value.page && value.page.uuid) {
                return value.page.uuid;
            }

            return null;
        },

        get suffixValue(): string | null | undefined {
            const {value} = this.props;

            if (value && value.suffix) {
                return value.suffix;
            }

            return null;
        },
    },
});
