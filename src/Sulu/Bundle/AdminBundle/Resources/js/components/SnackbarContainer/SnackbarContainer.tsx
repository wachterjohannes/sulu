import React from 'react';
import classNames from 'classnames';
import {Portal} from 'react-portal';
import {extendable} from '../../compat/extendable';
import snackbarContainerStyles from './snackbarContainer.scss';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    className?: string,
};

export default extendable(function SnackbarContainer({children, className}: Props) {
    return (
        <Portal>
            <div className={classNames(snackbarContainerStyles.container, className)}>
                {children}
            </div>
        </Portal>
    );
});
