import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import headerStyles from './header.scss';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    small: boolean,
};

export default extendable(function Header({children, small}: Props) {
    return (
        <div className={classNames(headerStyles.header, {[headerStyles.small]: small})}>{children}</div>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        small: false,
    },
});
