import React from 'react';
import classNames from 'classnames';
import {observer} from 'mobx-react';
import {Portal} from 'react-portal';
import snackbarContainerStyles from './snackbarContainer.scss';
import type {ReactNode} from 'react';

type Props = {
    children: ReactNode,
    className?: string,
};

@observer
class SnackbarContainer extends React.Component<Props> {
    render() {
        const {children, className} = this.props;

        return (
            <Portal>
                <div className={classNames(snackbarContainerStyles.container, className)}>
                    {children}
                </div>
            </Portal>
        );
    }
}

export default SnackbarContainer;
