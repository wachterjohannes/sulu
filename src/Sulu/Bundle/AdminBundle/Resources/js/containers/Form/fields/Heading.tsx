import React from 'react';
import {computed, decorate} from 'mobx';
import {extendable} from '../../../compat/extendable';
import HeadingComponent from '../../../components/Heading';
import type {ReactNode} from 'react';
import type {FieldTypeProps} from '../../../types';
import type {SchemaOptions} from '../types';

type Props<T> = Omit<FieldTypeProps<T>, 'children'> & {
    children?: ReactNode,
};

interface HeadingSelf {
    readonly schemaOptions: SchemaOptions,
    readonly description: string | undefined,
    readonly icon: string | undefined,
    readonly label: string | undefined,
}

const Heading = extendable(function Heading(props: Props<undefined>, self: HeadingSelf) {
    const {children} = props;

    return (
        <HeadingComponent
            description={self.description}
            icon={self.icon}
            label={self.label}
        >
            {children}
        </HeadingComponent>
    );
}, {
    methods: {
        get schemaOptions(): SchemaOptions {
            return this.props.schemaOptions;
        },

        get description(): string | undefined {
            return this.schemaOptions.description?.title;
        },

        get icon(): string | undefined {
            const icon = this.schemaOptions.icon?.value;

            if (icon !== undefined && typeof icon !== 'string') {
                throw new Error('The "icon" schemaOption of the Heading must be a string or undefined!');
            }

            return icon;
        },

        get label(): string | undefined {
            return this.schemaOptions.label?.title;
        },
    },
});

decorate(Heading, {
    schemaOptions: computed,
    description: computed,
    icon: computed,
    label: computed,
});

export default Heading;
