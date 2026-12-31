import classNames from 'classnames';
import {action, decorate, observable} from 'mobx';
import React, {Fragment} from 'react';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import Button from '../Button';
import {afterElementsRendered} from '../../utils/DOM';
import {addEscapeHandler, removeEscapeHandler} from '../../utils/EscapeKey';
import Backdrop from '../Backdrop';
import Portal from '../Portal';
import Snackbar, {type SnackbarType} from '../Snackbar';
import ToolbarButton from '../Toolbar/Button';
import Actions from './Actions';
import overlayStyles from './overlay.scss';
import type {Action, Size} from './types';
import type {ReactNode} from 'react';

type Props = {
    actions: Array<Action>,
    children: ReactNode,
    closable: boolean,
    closeSuccessMessage?: string,
    confirmDisabled: boolean,
    confirmLoading: boolean,
    confirmText?: string,
    footer?: ReactNode,
    onClose: () => void,
    onConfirm?: () => void,
    onSnackbarClick?: () => void,
    onSnackbarCloseClick?: () => void,
    open: boolean,
    size?: Size,
    snackbar?: ReactNode,
    snackbarMessage?: string,
    snackbarType: SnackbarType,
    title: string,
    toolbar?: ReactNode,
};

const CLOSE_ICON = 'su-times';
const SUCCESS_ICON = 'su-check';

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
    closeSuccessMessage,
    confirmDisabled,
    confirmLoading,
    confirmText,
    footer,
    onConfirm,
    onSnackbarClick,
    onSnackbarCloseClick,
    size,
    snackbar,
    snackbarMessage,
    snackbarType,
    title,
    toolbar,
}: Props, self: OverlaySelf) {
    const footerVisible = footer !== undefined || onConfirm !== undefined || actions.length > 0;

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
                            <section
                                aria-label={toolbar ? title : undefined}
                                className={classNames(
                                    overlayStyles.content,
                                    {[overlayStyles.withToolbar]: toolbar}
                                )}
                                role={toolbar ? 'dialog' : undefined}
                            >
                                {toolbar
                                    ? (
                                        <div className={overlayStyles.toolbar}>
                                            <div className={overlayStyles.toolbarActions}>{toolbar}</div>
                                            {closable &&
                                                <div
                                                    className={classNames(
                                                        overlayStyles.closeButton,
                                                        {[overlayStyles.closeButtonSuccess]: closeSuccessMessage}
                                                    )}
                                                >
                                                    <ToolbarButton
                                                        icon={closeSuccessMessage ? SUCCESS_ICON : CLOSE_ICON}
                                                        onClick={self.handleIconClick}
                                                        skin="light"
                                                        success={!!closeSuccessMessage}
                                                    />
                                                </div>
                                            }
                                            <span className={overlayStyles.liveRegion} role="status">
                                                {closeSuccessMessage}
                                            </span>
                                        </div>
                                    )
                                    : (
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
                                    )
                                }
                                <div className={overlayStyles.snackbar}>
                                    <Snackbar
                                        message={snackbarMessage || ''}
                                        onClick={onSnackbarClick}
                                        onCloseClick={onSnackbarCloseClick}
                                        type={snackbarType}
                                        visible={!!snackbarMessage}
                                    />
                                    {snackbar}
                                </div>
                                <article className={overlayStyles.article}>{children}</article>
                                {footerVisible &&
                                    <footer className={overlayStyles.footer}>
                                        {footer !== undefined ? footer : (
                                            <Fragment>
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
                                            </Fragment>
                                        )}
                                    </footer>
                                }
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
                removeEscapeHandler(this.close);
            }
        },

        componentDidUpdate(prevProps: Props) {
            const {closable, open} = this.props;

            if (prevProps.open !== open || prevProps.closable !== closable) {
                if (open && closable) {
                    addEscapeHandler(this.close);
                } else {
                    removeEscapeHandler(this.close);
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
            addEscapeHandler(self.close);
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
