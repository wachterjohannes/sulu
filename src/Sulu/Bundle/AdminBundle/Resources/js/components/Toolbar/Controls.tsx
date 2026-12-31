import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import controlsStyles from './controls.scss';
import type {Skin} from './types';
import type {ReactElement, ReactNode} from 'react';

type Props = {
    children: ReactNode,
    grow?: boolean,
    skin?: Skin,
};

const createChildren = (children: ReactNode, skin?: Skin) => (
    React.Children.map(children as ReactElement<{skin?: Skin}>[], (child) => (
        child ? React.cloneElement(child, {...child.props, skin}) : undefined
    ))
);

export default extendable(function Controls({children, grow, skin}: Props) {
    const controlsClass = classNames(
        controlsStyles.controls,
        skin && controlsStyles[skin],
        {
            [controlsStyles.grow]: grow,
        }
    );

    return (
        <div className={controlsClass}>
            {createChildren(children, skin)}
        </div>
    );
}, {
    defaultProps: {
        grow: false,
        skin: 'light',
    },
    statics: {
        createChildren,
    },
});
