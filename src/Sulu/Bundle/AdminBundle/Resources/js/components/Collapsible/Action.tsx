import React from 'react';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import collapsibleStyles from './collapsible.scss';
import type {ActionConfig} from './types';
import type {MouseEvent} from 'react';

type Props = {
    action: ActionConfig,
};

interface ActionSelf {
    handleClick: (event: MouseEvent<HTMLButtonElement>) => void,
}

export default extendable(function Action({action}: Props, self: ActionSelf) {
    return (
        <button
            aria-label={action.label}
            className={collapsibleStyles.action}
            onClick={self.handleClick}
            type="button"
        >
            <Icon name={action.icon} />
        </button>
    );
}, {
    setup(self) {
        self.handleClick = (event) => {
            event.stopPropagation();

            self.props.action.onClick();
        };
    },
});
