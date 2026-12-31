import React from 'react';
import {extendableGeneric} from '../../compat/extendable';
import Icon from '../Icon';
import actionStyles from './action.scss';

type Props<T> = {
    children: string,
    disabled: boolean,
    icon?: string,
    onAfterAction?: () => void,
    onClick: (value: T) => void,
    value: T,
};

export default extendableGeneric(function Action<T>(props: Props<T>, ...[self]: Array<any>) {
    const {disabled, icon} = props;

    return (
        <button
            className={actionStyles.action}
            disabled={disabled}
            onClick={self.handleButtonClick}
            type="button"
        >
            {icon && <Icon className={actionStyles.icon} name={icon} />}
            {props.children}
        </button>
    );
}, {
    defaultProps: {
        disabled: false,
        value: undefined,
    },
    setup(self) {
        self.handleButtonClick = () => {
            const {
                onClick,
                onAfterAction,
                value,
            } = self.props;

            onClick(value);

            if (onAfterAction) {
                onAfterAction();
            }
        };
    },
});
