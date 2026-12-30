import React from 'react';
import Item from './Item';
import Section from './Section';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    icon: string,
    onChange: (value?: any) => void,
    title?: string,
    value: any | null | undefined,
};

export default class SingleItemSection extends React.PureComponent<Props> {
    static defaultProps = {
        icon: 'su-check',
    };

    handleItemClick = (value?: any) => {
        this.props.onChange(value);
    };

    cloneChildren = (items: ReactNode) => {
        const {value, icon} = this.props;

        return React.Children.map(items, (item) => {
            if (!item) {
                return null;
            }

            return React.cloneElement(
                item,
                {
                    active: value === item.props.value,
                    onClick: this.handleItemClick,
                    icon,
                }
            );
        });
    };

    render() {
        const {
            title,
            children,
        } = this.props;

        return (
            <Section title={title}>
                {this.cloneChildren(children)}
            </Section>
        );
    }
}
