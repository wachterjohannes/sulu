import classNames from 'classnames';
import React from 'react';
import {extendable} from '../../compat/extendable';
import backdropStyles from './backdrop.scss';

type Props = {
    fixed: boolean,
    onClick?: () => void,
    visible: boolean,
};

export default extendable(function Backdrop(props: Props, self) {
    const {
        visible,
        fixed,
    } = props;
    const backdropClass = classNames(
        backdropStyles.backdrop,
        {
            [backdropStyles.visible]: visible,
            [backdropStyles.fixed]: fixed,
        }
    );

    return <div className={backdropClass} data-testid="backdrop" onClick={self.handleClick} role="button" />;
}, {
    defaultProps: {
        fixed: true,
        visible: true,
    },
    setup(self) {
        self.handleClick = () => {
            if (self.props.onClick) {
                self.props.onClick();
            }
        };
    },
});
