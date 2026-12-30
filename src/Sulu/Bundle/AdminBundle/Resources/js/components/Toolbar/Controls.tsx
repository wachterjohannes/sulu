import React from 'react';
import classNames from 'classnames';
import controlsStyles from './controls.scss';
import type {Group, Item, Skin} from './types';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    grow?: boolean,
    skin?: Skin,
};

export default class Controls extends React.PureComponent<Props> {
    static defaultProps = {
        grow: false,
        skin: 'light',
    };

    static createChildren(children: ReactNode, skin?: Skin) {
        return React.Children.map(children, (child: Item | Group | false) => {
            if (!child) {
                return;
            }

            // @ts-ignore
            return React.cloneElement(
                child,
                {
                    ...child.props,
                    skin,
                }
            );
        });
    }

    render() {
        const {
            children,
            grow,
            skin,
        } = this.props;

        const controlsClass = classNames(
            controlsStyles.controls,
            controlsStyles[skin],
            {
                [controlsStyles.grow]: grow,
            }
        );

        return (
            <div className={controlsClass}>
                {Controls.createChildren(children, skin)}
            </div>
        );
    }
}
