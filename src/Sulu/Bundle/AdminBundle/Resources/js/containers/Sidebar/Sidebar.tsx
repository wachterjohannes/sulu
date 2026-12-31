import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import sidebarStore from './stores/sidebarStore';
import sidebarRegistry from './registries/sidebarRegistry';
import sidebarStyles from './sidebar.scss';

type Props = {
    className?: string,
};

export default extendable(function Sidebar({className}: Props) {
    if (!sidebarStore.view || sidebarRegistry.isDisabled(sidebarStore.view)) {
        return null;
    }

    const Component = sidebarRegistry.get(sidebarStore.view);

    return (
        <aside className={classNames(sidebarStyles.sidebar, className)}>
            <Component {...sidebarStore.props} />
        </aside>
    );
});
