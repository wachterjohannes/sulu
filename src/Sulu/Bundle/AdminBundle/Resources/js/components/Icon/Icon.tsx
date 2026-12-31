import '@fortawesome/fontawesome-free/css/all.css';
import '@fortawesome/fontawesome-free/css/v4-shims.css';
import './sulu-icon.css';
import React from 'react';
import classNames from 'classnames';
import log from 'loglevel';
import {extendable} from '../../compat/extendable';
import iconStyles from './icon.scss';
import type {KeyboardEvent, SyntheticEvent} from 'react';

type Props = {
    'aria-hidden'?: boolean,
    className?: string,
    iconRef?: (ref?: HTMLSpanElement | null | undefined) => void,
    name: string,
    onClick?: () => void,
    style?: Record<string, any>,
};

interface IconSelf {
    handleClick: (event: SyntheticEvent<HTMLElement>) => void,
    handleKeypress: (event: KeyboardEvent<HTMLElement>) => void,
}

export default extendable(function Icon({
    'aria-hidden': ariaHidden,
    className,
    iconRef,
    name,
    onClick,
    style,
}: Props, self: IconSelf) {
    if (!name || !/^(su-|fa-|fas|fab)/.test(name)) {
        log.warn('Invalid icon given: "' + name + '"');

        return null;
    }

    const iconClass = classNames(
        name.startsWith('fa-') && 'fa',
        name,
        {
            [iconStyles.clickable]: onClick,
        },
        className
    );

    const onClickProperties = onClick
        ? {
            onClick: self.handleClick,
            onKeyPress: self.handleKeypress,
            role: 'button',
            tabIndex: 0,
        }
        : {};

    return (
        <span
            aria-hidden={ariaHidden ? true : undefined}
            aria-label={ariaHidden ? undefined : name}
            className={iconClass}
            ref={iconRef}
            style={style}
            {...onClickProperties}
        />
    );
}, {
    setup(self) {
        self.handleClick = (event) => {
            const {onClick} = self.props;

            if (onClick) {
                event.stopPropagation();
                onClick();
            }
        };

        self.handleKeypress = (event) => {
            const {onClick} = self.props;

            if (onClick && (event.key === 'Enter' || event.key === ' ')) {
                event.stopPropagation();
                onClick();
            }
        };
    },
});
