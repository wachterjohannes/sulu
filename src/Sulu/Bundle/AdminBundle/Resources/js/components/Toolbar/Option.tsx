import classNames from 'classnames';
import React from 'react';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import optionStyles from './option.scss';
import type {Skin} from './types';

const ICON_CHECKMARK = 'su-check';

type Props = {
    disabled?: boolean,
    label: string | number,
    onClick: (value: Record<string, any>) => void,
    selected?: boolean,
    size?: string,
    skin?: Skin,
    value: Record<string, any>,
};

interface OptionSelf {
    handleOnClick: () => void,
    props: Props,
}

export default extendable(function Option({
    skin,
    size,
    label,
    selected,
    disabled,
}: Props, self: OptionSelf) {
    const optionClass = classNames(
        optionStyles.option,
        skin && optionStyles[skin],
        size && optionStyles[size],
        {
            [optionStyles.isSelected]: selected,
        }
    );

    return (
        <li className={optionClass}>
            <button
                disabled={disabled}
                onClick={self.handleOnClick}
                type="button"
            >
                {selected &&
                    <Icon className={optionStyles.selectedIcon} name={ICON_CHECKMARK} />
                }
                {label}
            </button>
        </li>
    );
}, {
    setup(self) {
        self.handleOnClick = () => {
            const {onClick} = self.props;

            onClick(self.props.value);
        };
    },
});
