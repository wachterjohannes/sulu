import React from 'react';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import toolbarStyles from './toolbar.scss';
import type {ToolbarButton as ToolbarButtonProps} from './types';

export default extendable(function ToolbarButton(props: ToolbarButtonProps, self) {
    const {icon, skin} = props;

    const className = classNames(
        toolbarStyles.item,
        toolbarStyles[skin || '']
    );

    return (
        <button className={className} onClick={self.handleClick} type="button">
            <Icon name={icon} />
        </button>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        skin: 'primary',
    },
    setup(self) {
        self.handleClick = () => {
            self.props.onClick();
        };
    },
});
