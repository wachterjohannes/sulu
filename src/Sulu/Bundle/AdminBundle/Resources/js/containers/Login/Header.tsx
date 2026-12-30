import React from 'react';
import classNames from 'classnames';
import headerStyles from './header.scss';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    small: boolean,
};

export default class Header extends React.Component<Props> {
    static defaultProps = {
        small: false,
    };

    render() {
        const {children, small} = this.props;

        const className = classNames(
            headerStyles.header,
            {
                [headerStyles.small]: small,
            }
        );

        return (
            <div className={className}>{children}</div>
        );
    }
}
