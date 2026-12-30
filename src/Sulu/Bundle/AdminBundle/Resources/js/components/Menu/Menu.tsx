import React from 'react';
import Divider from './Divider';
import menuStyles from './menu.scss';
import type {ReactNode} from 'react';

type Props = {
    children?: ReactNode,
    menuRef?: (ref: HTMLUListElement) => void,
    style?: Record<string, any>,
};

export default class Menu extends React.PureComponent<Props> {
    static Divider = Divider;

    setRef = (ref?: HTMLUListElement | null | undefined) => {
        const {menuRef} = this.props;
        if (menuRef && ref) {
            menuRef(ref);
        }
    };

    render() {
        const {
            style,
            children,
        } = this.props;

        return (
            <ul
                className={menuStyles.menu}
                ref={this.setRef}
                style={style}
            >
                {children}
            </ul>
        );
    }
}
