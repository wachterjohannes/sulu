import React from 'react';
import jexl from 'jexl';
import {extendable} from '../../../compat/extendable';
import MemoryFormStoreFactory from '../../../containers/Form/stores/memoryFormStoreFactory';
import {parseDate} from '../../../utils/Date';
import {translate} from '../../../utils/Translator';
import workflowCheckCardStyles from './workflowCheckCard.scss';
import detailsCardStyles from './workflowTransitionRequestDetailsCard.scss';
import type {FormStoreInterface, Schema, SchemaEntry} from '../../../containers/Form/types';

export const REQUEST_FORM_KEY = 'workflow_transition_request_details';

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat(undefined, {dateStyle: 'medium', timeStyle: 'short'});
const DATE_FORMATTER = new Intl.DateTimeFormat(undefined, {dateStyle: 'medium'});

type Props = {
    data: {[key: string]: unknown},
};

type Row = {label: string, value: string};

interface WorkflowTransitionRequestDetailsCardSelf {
    collectRows(schema: Schema, rows: Array<Row>): void,
    formatOptionTitle(entry: SchemaEntry, value: unknown): string,
    formatValue(entry: SchemaEntry, value: unknown): string | undefined,
    formStore: FormStoreInterface,
    getRows(): Array<Row>,
    props: Props,
}

/**
 * Shows the values the requester entered as read-only text, leaving out empty fields, and the card if all are empty.
 */
export default extendable(function WorkflowTransitionRequestDetailsCard(
    props: Props,
    self: WorkflowTransitionRequestDetailsCardSelf
) {
    const rows = self.getRows();
    if (rows.length === 0) {
        return null;
    }

    return (
        <div className={workflowCheckCardStyles.card}>
            <div className={workflowCheckCardStyles.header}>
                <span className={workflowCheckCardStyles.headerText}>
                    {translate('sulu_content.workflow_transition_request.request_details')}
                </span>
            </div>
            <dl className={detailsCardStyles.list}>
                {rows.map((row) => (
                    <div className={detailsCardStyles.row} key={row.label}>
                        <dt className={detailsCardStyles.label}>{row.label}</dt>
                        <dd className={detailsCardStyles.value}>{row.value}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}, {
    setup(self) {
        self.formStore = MemoryFormStoreFactory.createFromFormKey(REQUEST_FORM_KEY);
    },
    methods: {
        formatOptionTitle(entry: SchemaEntry, value: unknown): string {
            const values = entry.options?.values?.value;
            if (Array.isArray(values)) {
                const option = values.find((candidate) => String(candidate.name) === String(value));
                if (option) {
                    return String(option.title ?? option.name);
                }
            }

            return String(value);
        },

        formatValue(entry: SchemaEntry, value: unknown): string | undefined {
            if (Array.isArray(value)) {
                const titles = value
                    .filter((item) => typeof item === 'string' || typeof item === 'number')
                    .map((item) => this.formatOptionTitle(entry, item));

                return titles.length > 0 ? titles.join(', ') : undefined;
            }

            if (typeof value === 'string') {
                if (value.trim() === '') {
                    return undefined;
                }

                if (entry.type === 'date') {
                    // A date has no time and no zone, so it is read as the local day. new Date() would read it as UTC.
                    const date = parseDate(value, 'YYYY-MM-DD');

                    return date ? DATE_FORMATTER.format(date) : value;
                }

                if (entry.type === 'datetime') {
                    const date = new Date(value);

                    return Number.isNaN(date.getTime()) ? value : DATE_TIME_FORMATTER.format(date);
                }

                return entry.type === 'single_select' ? this.formatOptionTitle(entry, value) : value;
            }

            if (typeof value === 'number') {
                return entry.type === 'single_select' ? this.formatOptionTitle(entry, value) : String(value);
            }

            if (typeof value === 'boolean') {
                return translate(value ? 'sulu_admin.yes' : 'sulu_admin.no');
            }

            return undefined;
        },

        collectRows(schema: Schema, rows: Array<Row>) {
            Object.keys(schema).forEach((key) => {
                const entry = schema[key];
                // The form keeps what was typed into a field that is hidden again, and the reviewer must not read it.
                if (entry.visibleCondition && !jexl.evalSync(entry.visibleCondition, this.props.data)) {
                    return;
                }

                // A section only groups fields. Their values sit at the top level of the data.
                if (entry.type === 'section') {
                    if (entry.items) {
                        this.collectRows(entry.items, rows);
                    }

                    return;
                }

                const value = this.formatValue(entry, this.props.data[key]);
                if (value !== undefined && value !== null) {
                    rows.push({label: entry.label || key, value});
                }
            });
        },

        getRows(): Array<Row> {
            if (this.formStore.loading) {
                return [];
            }

            const rows: Array<Row> = [];
            this.collectRows(this.formStore.schema, rows);

            return rows;
        },
    },
});
