import React from 'react';
import {action, decorate, observable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils/Translator';
import Icon from '../Icon';
import snackbarStyles from './snackbar.scss';
import type {MouseEvent} from 'react';

export type SnackbarType = 'error' | 'warning' | 'info' | 'success';

type ActionType = {
    label: string,
    onClick: () => void,
};

type Props = {
    actions?: Array<ActionType>,
    icon?: string,
    message: string,
    onClick?: () => void,
    onCloseClick?: () => void,
    skin: 'static' | 'floating',
    title?: string,
    type: SnackbarType,
    visible: boolean,
};

const ICONS = {
    error: 'su-exclamation-triangle',
    warning: 'su-bell',
    info: 'su-exclamation-circle',
    success: 'su-check-circle',
};

const DEFAULT_SNACKBAR_TYPE: SnackbarType = 'error';

interface SnackbarActionSelf {
    handleClick: (event: MouseEvent<HTMLButtonElement>) => void,
}

const SnackbarAction = extendable(function SnackbarAction({action}: {action: ActionType}, self: SnackbarActionSelf) {
    return (
        <button className={snackbarStyles.action} onClick={self.handleClick} type="button">
            {action.label}
        </button>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleClick = (event) => {
            // nested inside the clickable snackbar, so its own onClick must not be triggered as well
            event.stopPropagation();

            self.props.action.onClick();
        };
    },
});

interface SnackbarSelf {
    handleTransitionEnd: () => void,
    message: string | null | undefined,
    props: Props,
    title: string | null | undefined,
    type: SnackbarType,
    updateMessage: () => void,
    updateType: () => void,
}

const Snackbar = extendable(function Snackbar(
    {actions, icon, onCloseClick, onClick, skin, visible}: Props,
    self: SnackbarSelf
) {
    const snackbarClass = classNames(
        snackbarStyles.snackbar,
        snackbarStyles[self.type],
        {
            [snackbarStyles.clickable]: onClick,
            [snackbarStyles.floating]: skin === 'floating',
            [snackbarStyles.visible]: visible,
        }
    );

    return (
        <div className={snackbarClass} onClick={onClick} onTransitionEnd={self.handleTransitionEnd} role="button">
            <Icon className={snackbarStyles.icon} name={icon || ICONS[self.type]} />
            <div className={snackbarStyles.text}>
                {
                    skin === 'static'
                        ? <>
                            <strong>{self.title ?? translate('sulu_admin.' + self.type)}</strong>{' - '}
                        </>
                        : null
                }
                {self.message}
            </div>
            {actions && actions.length > 0 &&
                <div className={snackbarStyles.actions}>
                    {actions.map((snackbarAction) => (
                        <SnackbarAction action={snackbarAction} key={snackbarAction.label} />
                    ))}
                </div>
            }
            {onCloseClick &&
                <Icon className={snackbarStyles.closeIcon} name="su-times" onClick={onCloseClick} />
            }
        </div>
    );
}, {
    defaultProps: {
        skin: 'static',
        visible: true,
    },
    methods: {
        componentDidMount() {
            this.updateMessage();
            this.updateType();
        },

        componentDidUpdate(prevProps: Props) {
            const {message, title, type, visible} = this.props;

            if (!visible) {
                return;
            }

            if (prevProps.visible !== visible || prevProps.message !== message || prevProps.title !== title) {
                this.updateMessage();
            }

            if (prevProps.visible !== visible || prevProps.type !== type) {
                this.updateType();
            }
        },
    },
    setup(self) {
        self.type = DEFAULT_SNACKBAR_TYPE;

        self.updateMessage = action(() => {
            self.message = self.props.message;
            self.title = self.props.title;
        });

        self.updateType = action(() => {
            self.type = self.props.type;
        });

        self.handleTransitionEnd = action(() => {
            const {visible} = self.props;

            if (!visible) {
                self.message = undefined;
                self.title = undefined;
                self.type = DEFAULT_SNACKBAR_TYPE;
            }
        });
    },
});

decorate(Snackbar, {
    message: observable,
    title: observable,
    type: observable,
});

export default Snackbar;
