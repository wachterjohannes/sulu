import React from 'react';
import Divider from '../Divider';
import Grid from '../Grid';
import Field from './Field';
import gridStyles from './grid.scss';
import type {ColSpan} from '../Grid';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode | null | undefined,
    colSpan: ColSpan,
    label?: string,
};

export default class Section extends React.Component<Props> {
    static defaultProps = {
        colSpan: 12,
    };

    render() {
        const {children, label, colSpan} = this.props;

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
                {(((fields) as any) as ReactNode)}
            </Grid.Section>
        );
    }
}
