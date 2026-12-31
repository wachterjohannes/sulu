import React from 'react';
import {extendable} from '../../compat/extendable';
import Button from '../Button';
import actionsStyles from './actions.scss';
import type {Action} from './types';

type Props = {
    actions: Array<Action>,
};

export default extendable(function Actions({actions}: Props) {
    if (!actions.length) {
        return null;
    }

    return (
        <div className={actionsStyles.actions}>
            {actions.map((action, index) => (
                <Button
                    key={index}
                    onClick={action.onClick}
                    skin="link"
                >
                    {action.title}
                </Button>
            ))}
        </div>
    );
});
