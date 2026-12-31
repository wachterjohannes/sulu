import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Button from './Button';
import Controls from './Controls';
import Dropdown from './Dropdown';
import Items from './Items';
import Icons from './Icons';
import Popover from './Popover';
import Toggler from './Toggler';
import Select from './Select';
import toolbarStyles from './toolbar.scss';
import type {Skin} from './types';
import type {ReactElement, ReactNode} from 'react';

type Props = {
    children: ReactNode,
    skin?: Skin,
};

const createChildren = (children: ReactNode, skin?: Skin) => (
    React.Children.map(children as ReactElement<{skin?: Skin}>[], (child) => (
        child ? React.cloneElement(child, {...child.props, skin}) : null
    ))
);

export default extendable(function Toolbar({children, skin}: Props) {
    return (
        <nav className={classNames(toolbarStyles.toolbar, skin && toolbarStyles[skin])}>
            {createChildren(children, skin)}
        </nav>
    );
}, {
    defaultProps: {
        skin: 'light',
    },
    statics: {
        Button,
        Controls,
        Dropdown,
        Icons,
        Items,
        Popover,
        Select,
        Toggler,
        createChildren,
    },
});
