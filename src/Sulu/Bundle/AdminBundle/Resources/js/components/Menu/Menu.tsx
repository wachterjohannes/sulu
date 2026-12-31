import React from 'react';
import {extendable} from '../../compat/extendable';
import Divider from './Divider';
import menuStyles from './menu.scss';
import type {ReactNode} from 'react';

type Props = {
    children?: ReactNode,
    menuRef?: (ref: HTMLUListElement) => void,
    style?: Record<string, any>,
};

interface MenuSelf {
    setRef: (ref?: HTMLUListElement | null | undefined) => void,
}

export default extendable(function Menu({children, style}: Props, self: MenuSelf) {
    return (
        <ul className={menuStyles.menu} ref={self.setRef} style={style}>
            {children}
        </ul>
    );
}, {
    setup(self) {
        self.setRef = (ref) => {
            if (ref) {
                self.props.menuRef?.(ref);
            }
        };
    },
    statics: {Divider},
});
