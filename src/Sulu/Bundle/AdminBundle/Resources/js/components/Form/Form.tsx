import React from 'react';
import {extendable} from '../../compat/extendable';
import Grid from '../Grid';
import Field from './Field';
import Section from './Section';
import gridStyles from './grid.scss';
import type {ReactElement, ReactNode} from 'react';

type Props = {
    children: ReactNode,
    skin?: 'light' | 'dark',
};

interface FormSelf {
    cloneChildren: () => ReactNode,
}

export default extendable(function Form(props: Props, self: FormSelf) {
    return (
        <Grid className={gridStyles.grid}>
            {self.cloneChildren()}
        </Grid>
    );
}, {
    alwaysRenders: true,
    methods: {
        cloneChildren() {
            const {children, skin} = this.props;

            return React.Children.map(children as Array<ReactElement<Pick<Props, 'skin'>> | null>, (child) => (
                child ? React.cloneElement(child, {skin}) : null
            ));
        },
    },
    statics: {Field, Section},
});
