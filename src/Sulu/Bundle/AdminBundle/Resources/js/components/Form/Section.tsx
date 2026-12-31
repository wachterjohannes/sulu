import React from 'react';
import {extendable} from '../../compat/extendable';
import Divider from '../Divider';
import Grid from '../Grid';
import gridStyles from './grid.scss';
import type {ColSpan} from '../Grid';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode | null | undefined,
    colSpan: ColSpan,
    label?: string,
};

export default extendable(function Section({children, label, colSpan}: Props) {
    const fields = React.Children.toArray(children);
    if (label || colSpan === 12) {
        fields.unshift(
            <Grid.Item className={gridStyles.dividerContainer} colSpan={12} key={fields.length}>
                <Divider>
                    {label}
                </Divider>
            </Grid.Item>
        );
    }

    return (
        <Grid.Section className={gridStyles.gridSection} colSpan={colSpan}>
            {fields}
        </Grid.Section>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        colSpan: 12,
    },
});
