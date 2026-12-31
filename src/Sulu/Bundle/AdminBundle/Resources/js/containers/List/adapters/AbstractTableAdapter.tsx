import {computed, decorate} from 'mobx';
import React from 'react';
import {extendable} from '../../../compat/extendable';
import GhostIndicator from '../../../components/GhostIndicator';
import PublishIndicator from '../../../components/PublishIndicator';
import Table from '../../../components/Table';
import listFieldTransformerRegistry from '../registries/listFieldTransformerRegistry';
import AbstractAdapter, {inherit} from './AbstractAdapter';
import abstractTableAdapterStyles from './abstractTableAdapter.scss';
import type {ReactNode} from 'react';
import type {ListAdapterProps, Schema} from '../types';

export interface AbstractTableAdapterSelf {
    readonly schema: Schema,
    renderCells(item: Record<string, any>): Array<any>,
    renderHeaderCells(): Array<any>,
}

const AbstractTableAdapter = inherit(extendable(function AbstractTableAdapter(
    props: ListAdapterProps, // eslint-disable-line @typescript-eslint/no-unused-vars
    self: AbstractTableAdapterSelf // eslint-disable-line @typescript-eslint/no-unused-vars
) {
    return null;
}, {
    defaultProps: {
        data: [],
    },
    methods: {
        get schema(): Schema {
            const {schema} = this.props;

            const newSchema: Schema = {};

            for (const key of Object.keys(schema)) {
                if (schema[key].visibility === 'never' || schema[key].visibility === 'no') {
                    continue;
                }

                newSchema[key] = schema[key];
            }

            return newSchema;
        },

        renderCells(item: Record<string, any>): Array<any> {
            const schemaKeys = Object.keys(this.schema);

            return schemaKeys.map((schemaKey, index) => {
                const transformer = listFieldTransformerRegistry.get(this.schema[schemaKey].type);
                const value = transformer.transform(
                    item[schemaKey],
                    this.schema[schemaKey].transformerTypeParameters,
                    item
                );

                const indicators: Array<ReactNode> = [];
                if (index === 0) {
                    if (item.ghostLocale) {
                        indicators.push(
                            <GhostIndicator
                                className={abstractTableAdapterStyles.ghostIndicator}
                                key="ghost"
                                locale={item.ghostLocale}
                            />
                        );
                    } else {
                        if (item.publishedState !== undefined || item.published !== undefined) {
                            const draft = !item.publishedState;
                            const published = !!item.published;

                            if (draft || !published) {
                                indicators.push(
                                    <PublishIndicator
                                        className={abstractTableAdapterStyles.publishIndicator}
                                        draft={draft}
                                        key="publish"
                                        published={published}
                                    />
                                );
                            }
                        }
                    }
                }

                return (
                    <Table.Cell key={item.id + schemaKey} width={this.schema[schemaKey].width}>
                        {indicators}
                        {value}
                    </Table.Cell>
                );
            });
        },

        renderHeaderCells(): Array<any> {
            const {onSort, sortColumn, sortOrder} = this.props;
            const schemaKeys = Object.keys(this.schema);

            return schemaKeys.map((schemaKey) => {
                const columnSchema = this.schema[schemaKey];
                const label = columnSchema.label ? columnSchema.label : schemaKey;

                return (
                    <Table.HeaderCell
                        key={schemaKey}
                        name={schemaKey}
                        onClick={columnSchema.sortable ? onSort : undefined}
                        sortOrder={sortColumn === schemaKey ? sortOrder : undefined}
                        width={this.schema[schemaKey].width}
                    >
                        {label}
                    </Table.HeaderCell>
                );
            });
        },
    },
    statics: {
        hasColumnOptions: true,
    },
}), AbstractAdapter);

decorate(AbstractTableAdapter, {
    schema: computed,
});

export default AbstractTableAdapter;
