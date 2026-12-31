import classNames from 'classnames';
import Mousetrap from 'mousetrap';
import {action, decorate, observable} from 'mobx';
import React, {Fragment} from 'react';
import {Portal} from 'react-portal';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import Button from '../Button';
import {afterElementsRendered} from '../../utils/DOM';
import Backdrop from '../Backdrop';
import Snackbar, {type SnackbarType} from '../Snackbar';
import Actions from './Actions';
import overlayStyles from './overlay.scss';
import type {Action, Size} from './types';
import type {ReactNode} from 'react';

type Props = {
    actions: Array<Action>,
    children: ReactNode,
    closable: boolean,
    confirmDisabled: boolean,
    confirmLoading: boolean,
    confirmText?: string,
    onClose: () => void,
    onConfirm?: () => void,
    onSnackbarClick?: () => void,
    onSnackbarCloseClick?: () => void,
    open: boolean,
    size?: Size,
    snackbarMessage?: string,
    snackbarType: SnackbarType,
    title: string,
};

const CLOSE_ICON = 'su-times';
const CLOSE_OVERLAY_KEY = 'esc';

interface OverlaySelf {
    close: () => void,
    handleIconClick: () => void,
    handleTransitionEnd: () => void,
    open: boolean,
    props: Props,
    visible: boolean,
}

const Overlay = extendable(function Overlay({
    actions,
    children,
    closable,
    confirmDisabled,
    confirmLoading,
    confirmText,
    onConfirm,
    onSnackbarClick,
    onSnackbarCloseClick,
    size,
    snackbarMessage,
    snackbarType,
    title,
}: Props, self: OverlaySelf) {
    const footerVisible = onConfirm !== undefined || actions.length > 0;

    const {open, visible} = self;

    const containerClass = classNames(
        overlayStyles.container,
        {
            [overlayStyles.isDown]: open,
        }
    );

    const overlayClass = classNames(
        overlayStyles.overlay,
        size && overlayStyles[size]
    );

    return (
        <Fragment>
            {visible &&
                <Portal>
                    <Backdrop />
                    <div
                        className={containerClass}
                        onTransitionEnd={self.handleTransitionEnd}
                    >
                        <div className={overlayClass}>
                            <section className={overlayStyles.content}>
                                <header className={overlayStyles.header}>
                                    <h2>{title}</h2>
                                    {closable &&
                                        <Icon
                                            className={overlayStyles.icon}
                                            name={CLOSE_ICON}
                                            onClick={self.handleIconClick}
                                        />
                                    }
                                </header>
                                <article className={overlayStyles.article}>{children}</article>
                                {footerVisible &&
                                    <footer className={overlayStyles.footer}>
                                        {actions.length > 0 && (
                                            <Actions actions={actions} />
                                        )}
                                        {onConfirm !== undefined && (
                                            <Button
                                                disabled={confirmDisabled}
                                                loading={confirmLoading}
                                                onClick={onConfirm}
                                                skin="primary"
                                            >
                                                {confirmText}
                                            </Button>
                                        )}
                                    </footer>
                                }
                                <div className={overlayStyles.snackbar}>
                                    <Snackbar
                                        message={snackbarMessage || ''}
                                        onClick={onSnackbarClick}
                                        onCloseClick={onSnackbarCloseClick}
                                        type={snackbarType}
                                        visible={!!snackbarMessage}
                                    />
                                </div>
                            </section>
                        </div>
                    </div>
                </Portal>
            }
        </Fragment>
    );
}, {
    defaultProps: {
        actions: [],
        closable: true,
        confirmDisabled: false,
        confirmLoading: false,
        snackbarType: 'error',
    },
    methods: {
        componentWillUnmount() {
            if (this.props.open && this.props.closable) {
                Mousetrap.unbind(CLOSE_OVERLAY_KEY);
            }
        },

        componentDidUpdate(prevProps: Props) {
            const {closable, open} = this.props;

            if (prevProps.open !== open || prevProps.closable !== closable) {
                if (open && closable) {
                    Mousetrap.bind(CLOSE_OVERLAY_KEY, this.close);
                } else {
                    Mousetrap.unbind(CLOSE_OVERLAY_KEY);
                }
            }

            if (prevProps.open !== open) {
                afterElementsRendered(action(() => {
                    this.open = open;
                }));
            }

            if (prevProps.open === false && open === true) {
                this.visible = true;
            }
        },
    },
    setup(self) {
        self.open = false;
        self.visible = false;

        self.close = () => {
            self.props.onClose();
        };

        self.handleTransitionEnd = action(() => {
            const {open} = self.props;
            if (!open) {
                self.visible = false;
            }
        });

        self.handleIconClick = () => {
            self.close();
        };

        const {closable, open} = self.props;

        if (open && closable) {
            Mousetrap.bind(CLOSE_OVERLAY_KEY, self.close);
        }

        self.open = open;
        self.visible = open;
    },
});

decorate(Overlay, {
    open: observable,
    visible: observable,
    componentDidUpdate: action,
});

export default Overlay;
