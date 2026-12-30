import React from 'react';
import classNames from 'classnames';
import baseItemStyles from './baseItem.scss';
import type {ReactNode} from 'react';
import type {BaseItemProps} from './types';

type Props = Omit<BaseItemProps, 'children' | 'className'> & {
    children: ReactNode | null | undefined,
    className: string,
};

export default class BaseItem extends React.PureComponent<Props> {
    render() {
        const {
            colSpan,
            children,
            className,
            spaceAfter,
            spaceBefore,
        } = this.props;

        const baseItemClass = classNames(
            className,
            baseItemStyles.colSpan,
            baseItemStyles['colSpan-' + colSpan],
            baseItemStyles['space-before-' + spaceBefore],
            baseItemStyles['space-after-' + spaceAfter]
        );

        return (
            <div
                className={baseItemClass}
            >
                {children}
            </div>
        );
    }
}
