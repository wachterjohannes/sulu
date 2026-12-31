import React from 'react';
import {extendable} from '../../compat/extendable';
import Item from './Item';
import Section from './Section';
import type {ReactElement, ReactNode} from 'react';

type Props = {
    children: ReactNode,
    icon: string,
    onChange: (value?: any) => void,
    title?: string,
    value: any | null | undefined,
};

export default extendable(function SingleItemSection(props: Props, self) {
    const {
        title,
        children,
    } = props;

    return (
        <Section title={title}>
            {self.cloneChildren(children)}
        </Section>
    );
}, {
    defaultProps: {
        icon: 'su-check',
    },
    setup(self) {
        self.handleItemClick = (value?: any) => {
            self.props.onChange(value);
        };

        self.cloneChildren = (items: ReactNode) => {
            const {value, icon} = self.props;

            return React.Children.map(items as Array<ReactElement<any>>, (item) => {
                if (!item) {
                    return null;
                }

                return React.cloneElement(
                    item,
                    {
                        active: value === item.props.value,
                        onClick: self.handleItemClick,
                        icon,
                    }
                );
            });
        };
    },
});
