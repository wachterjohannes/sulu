import React from 'react';
import {computed, decorate} from 'mobx';
import jexl from 'jexl';
import {extendable} from '../../compat/extendable';
import Form from '../../components/Form';
import conditionDataProviderRegistry from './registries/conditionDataProviderRegistry';
import FormInspector from './FormInspector';
import type {ReactNode} from 'react';
import type {SchemaEntry} from './types';

type Props = {
    children: false | ReactNode,
    data: Record<string, any>,
    dataPath: string,
    formInspector: FormInspector,
    name: string,
    schema: SchemaEntry,
};

interface SectionSelf {
    readonly conditionData: Record<string, any>,
    readonly visible: boolean,
}

const Section = extendable(function Section(props: Props, self: SectionSelf) {
    if (!self.visible) {
        return null;
    }

    const {children, name, schema} = props;
    const {colSpan, description, label} = schema;

    return (
        <Form.Section colSpan={colSpan} description={description} key={name} label={label}>
            {children}
        </Form.Section>
    );
}, {
    methods: {
        get conditionData(): Record<string, any> {
            const {data, dataPath, formInspector} = this.props;

            return conditionDataProviderRegistry.getAll().reduce(
                function(data, conditionDataProvider) {
                    return {...data, ...conditionDataProvider(data, dataPath, formInspector)};
                },
                {...data}
            );
        },

        get visible(): boolean {
            const {schema} = this.props;

            if (!schema.visibleCondition) {
                return true;
            }

            return jexl.evalSync(schema.visibleCondition, this.conditionData);
        },
    },
});

decorate(Section, {
    conditionData: computed,
    visible: computed,
});

export default Section;
