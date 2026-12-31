import React from 'react';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import Item from './Item';
import breadcrumbStyles from './breadcrumb.scss';
import type {ComponentProps, ReactElement, ReactNode} from 'react';

const ICON_ANGLE_RIGHT = 'su-angle-right';

type Props = {
    children: ReactNode,
    onItemClick?: (value?: string | number) => void,
};

export default extendable(function Breadcrumb(props: Props, self) {
    const {
        children,
    } = props;
    const items = self.createItems(children);

    return (
        <ul className={breadcrumbStyles.breadcrumb}>
            {items}
        </ul>
    );
}, {
    setup(self) {
        self.handleItemClick = (value?: string | number) => {
            const {onItemClick} = self.props;

            if (onItemClick) {
                onItemClick(value);
            }
        };
    },
    methods: {
        createItems(originalItems: ReactNode) {
            const childrenCount = React.Children.count(originalItems);

            const items = originalItems as Array<ReactElement<ComponentProps<typeof Item>>>;

            return React.Children.map(items, (item, index) => {
                const lastItem = (index === childrenCount - 1);

                return (
                    <li>
                        {React.cloneElement(item, {
                            value: item.props.value,
                            onClick: (!lastItem) ? this.handleItemClick : undefined,
                        })}
                        {!lastItem &&
                            <Icon className={breadcrumbStyles.arrow} name={ICON_ANGLE_RIGHT} />
                        }
                    </li>
                );
            });
        },
    },
    statics: {
        Item,
    },
});
