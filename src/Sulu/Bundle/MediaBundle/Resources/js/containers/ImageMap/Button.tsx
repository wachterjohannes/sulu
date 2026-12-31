import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Icon} from 'sulu-admin-bundle/components';
import buttonStyles from './button.scss';

type Props = {
    disabled: boolean,
    icon: string,
    onClick: () => void,
};

interface ButtonSelf {
    handleClick: (event: React.SyntheticEvent<HTMLButtonElement>) => void,
}

const Button = extendable(function Button(props: Props, self: ButtonSelf) {
    const {disabled, icon} = props;

    return (
        <button
            className={buttonStyles.button}
            disabled={disabled}
            onClick={self.handleClick}
            type="button"
        >
            <Icon name={icon} />
        </button>
    );
}, {
    defaultProps: {
        disabled: false,
    },
    setup(self) {
        self.handleClick = (event: React.SyntheticEvent<HTMLButtonElement>) => {
            const {onClick} = self.props;

            event.preventDefault();
            onClick();
        };
    },
});

export default Button;
