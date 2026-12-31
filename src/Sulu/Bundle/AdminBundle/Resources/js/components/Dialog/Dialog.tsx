import classNames from 'classnames';
import {action, decorate, observable} from 'mobx';
import React, {Fragment} from 'react';
import {Portal} from 'react-portal';
import {extendable} from '../../compat/extendable';
import {afterElementsRendered} from '../../utils/DOM';
import Backdrop from '../Backdrop';
import Button from '../Button';
import Snackbar, {type SnackbarType} from '../Snackbar';
import dialogStyles from './dialog.scss';
import type {ReactNode} from 'react';

type Props = {
    align: 'left' | 'center',
    cancelText?: string,
    children: ReactNode,
    confirmDisabled: boolean,
    confirmLoading: boolean,
    confirmText: string,
    onCancel?: () => void,
    onConfirm: () => void,
    onSnackbarClick?: () => void,
    onSnackbarCloseClick?: () => void,
    open: boolean,
    size?: 'small' | 'large',
    snackbarMessage?: string,
    snackbarType: SnackbarType,
    title: string,
};

const Dialog = extendable(function Dialog(props: Props, self) {
    const {
        align,
        children,
        confirmDisabled,
        cancelText,
        confirmLoading,
        confirmText,
        onCancel,
        onConfirm,
        onSnackbarClick,
        onSnackbarCloseClick,
        size,
        snackbarMessage,
        snackbarType,
        title,
    } = props;

    const {open, visible} = self;

    const containerClass = classNames(
        dialogStyles.dialogContainer,
        {
            [dialogStyles.open]: open,
        }
    );

    const dialogClass = classNames(
        dialogStyles.dialog,
        {
            [dialogStyles[size || '']]: size,
        }
    );

    const articleStyle = classNames(
        dialogStyles.article,
        {
            [dialogStyles[align]]: align,
        }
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
                        <div className={dialogClass}>
                            <section className={dialogStyles.content}>
                                <div className={dialogStyles.snackbar}>
                                    <Snackbar
                                        message={snackbarMessage || ''}
                                        onClick={onSnackbarClick}
                                        onCloseClick={onSnackbarCloseClick}
                                        type={snackbarType}
                                        visible={!!snackbarMessage}
                                    />
                                </div>

                                <header className={dialogStyles.header}>
                                    <span className={dialogStyles.headerItem}>
                                        {title}
                                    </span>
                                </header>
                                <article className={articleStyle}>
                                    {children}
                                </article>
                                <footer className={dialogStyles.footer}>
                                    <Button
                                        disabled={confirmDisabled}
                                        loading={confirmLoading}
                                        onClick={onConfirm}
                                        skin="primary"
                                    >
                                        {confirmText}
                                    </Button>
                                    {onCancel && cancelText &&
                                        <Button onClick={onCancel} skin="secondary">
                                            {cancelText}
                                        </Button>
                                    }
                                </footer>
                            </section>
                        </div>
                    </div>
                </Portal>
            }
        </Fragment>
    );
}, {
    defaultProps: {
        align: 'center',
        confirmDisabled: false,
        confirmLoading: false,
        snackbarType: 'error',
    },
    setup(self) {
        self.open = self.props.open;
        self.visible = self.props.open;

        self.handleTransitionEnd = action(() => {
            const {open} = self.props;
            if (!open) {
                self.visible = false;
            }
        });
    },
    methods: {
        componentDidUpdate(prevProps: Props) {
            const {open} = this.props;

            if (prevProps.open === false && open === true) {
                this.visible = true;
            }

            if (prevProps.open !== open) {
                afterElementsRendered(action(() => {
                    this.open = open;
                }));
            }
        },
    },
});

decorate(Dialog, {
    open: observable,
    visible: observable,
    componentDidUpdate: action,
});

export default Dialog;
