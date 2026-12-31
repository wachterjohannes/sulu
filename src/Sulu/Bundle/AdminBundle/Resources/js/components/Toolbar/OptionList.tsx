import classNames from 'classnames';
import React from 'react';
import {extendable} from '../../compat/extendable';
import Option from './Option';
import optionListStyles from './optionList.scss';
import type {Skin} from './types';

type Props = {
    onClose?: () => void,
    onOptionClick: (option: any) => void,
    options: Array<Record<string, any>>,
    size?: string,
    skin?: Skin,
    value?: string | null | undefined | number,
};

interface OptionListSelf {
    handleOptionClick: (option: Record<string, any>) => void,
    props: Props,
}

export default extendable(function OptionList({
    size,
    value,
    options,
    skin,
}: Props, self: OptionListSelf) {
    const optionListClass = classNames(
        optionListStyles.optionList,
        skin && optionListStyles[skin],
        size && optionListStyles[size]
    );

    return (
        <ul className={optionListClass}>
            {
                options.map((option, index: number) => {
                    const selected = option.value ? option.value === value : false;

                    return (
                        <Option
                            disabled={option.disabled}
                            key={index}
                            label={option.label}
                            onClick={self.handleOptionClick}
                            selected={selected}
                            size={size}
                            skin={skin}
                            value={option}
                        />
                    );
                })
            }
        </ul>
    );
}, {
    setup(self) {
        self.handleOptionClick = (option: Record<string, any>) => {
            const {onClose, onOptionClick} = self.props;
            if (onOptionClick) {
                onOptionClick(option);
            }

            if (onClose) {
                onClose();
            }
        };
    },
});
