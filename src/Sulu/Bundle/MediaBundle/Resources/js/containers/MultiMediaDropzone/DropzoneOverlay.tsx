import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import Mousetrap from 'mousetrap';
import {translate} from 'sulu-admin-bundle/utils';
import {Icon} from 'sulu-admin-bundle/components';
import Portal from 'sulu-admin-bundle/components/Portal';
import dropzoneOverlayStyles from './dropzoneOverlay.scss';
import type {ReactNode, SyntheticEvent} from 'react';

type Props = {
    children?: ReactNode,
    onClick: () => void,
    onClose: () => void,
    onDragLeave: () => void,
    open: boolean,
};

const CLOSE_OVERLAY_KEY = 'esc';

interface DropzoneOverlaySelf {
    handleClose: () => void,
    handleClick: (event: SyntheticEvent) => void,
}

const DropzoneOverlay = extendable(function DropzoneOverlay(props: Props, self: DropzoneOverlaySelf) {
    const {
        onDragLeave,
        open,
        children,
    } = props;

    if (!open) {
        return null;
    }

    return (
        <Portal>
            <div
                className={dropzoneOverlayStyles.dropzoneOverlay}
                onClick={self.handleClose}
                onDragLeave={onDragLeave}
                role="button"
            >
                <div
                    className={dropzoneOverlayStyles.dropArea}
                    onClick={self.handleClick}
                    role="button"
                    tabIndex={0}
                >
                    <div className={dropzoneOverlayStyles.uploadInfoContainer}>
                        {children &&
                            <div className={dropzoneOverlayStyles.uploadInfo}>
                                <Icon className={dropzoneOverlayStyles.uploadIcon} name="su-upload" />
                                <div className={dropzoneOverlayStyles.uploadInfoHeadline}>
                                    {translate('sulu_media.drop_files_to_upload')}
                                </div>
                                <div className={dropzoneOverlayStyles.uploadInfoSubline}>
                                    {translate('sulu_media.click_here_to_upload')}
                                </div>
                            </div>
                        }
                    </div>
                    <ul className={dropzoneOverlayStyles.mediaItems}>
                        {children && React.Children.map(children, (mediaItem, index) => (
                            <li key={index}>{mediaItem}</li>
                        ))}
                    </ul>
                </div>
                <Icon
                    className={dropzoneOverlayStyles.closeIcon}
                    name="su-times"
                    onClick={self.handleClose}
                />
            </div>
        </Portal>
    );
}, {
    defaultProps: {
        open: false,
    },
    setup(self) {
        self.handleClose = () => {
            self.props.onClose();
        };

        self.handleClick = (event: SyntheticEvent) => {
            event.stopPropagation();
            self.props.onClick();
        };

        const {onClose, open} = self.props;

        if (open) {
            Mousetrap.bind(CLOSE_OVERLAY_KEY, onClose);
        }
    },
    methods: {
        componentDidUpdate(prevProps: Props) {
            const {onClose, open} = this.props;

            if (prevProps.open !== open) {
                if (open) {
                    Mousetrap.bind(CLOSE_OVERLAY_KEY, onClose);
                } else {
                    Mousetrap.unbind(CLOSE_OVERLAY_KEY);
                }
            }
        },

        componentWillUnmount() {
            if (this.props.open) {
                Mousetrap.unbind(CLOSE_OVERLAY_KEY);
            }
        },
    },
});

export default DropzoneOverlay;
