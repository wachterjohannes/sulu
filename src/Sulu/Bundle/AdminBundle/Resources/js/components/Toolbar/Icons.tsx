import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import iconsStyles from './icons.scss';
import type {ReactNode} from 'react';
import type {Skin} from './types';

type Props = {
    children: ReactNode,
    skin?: Skin,
};

export default extendable(function Icons({children, skin}: Props) {
    return (
        <div className={classNames(iconsStyles.icons, skin && iconsStyles[skin])}>
            {React.Children.map(children, (child) => (
                <div className={iconsStyles.icon}>
                    {child}
                </div>
            ))}
        </div>
    );
}, {
    defaultProps: {
        skin: 'light',
    },
});
