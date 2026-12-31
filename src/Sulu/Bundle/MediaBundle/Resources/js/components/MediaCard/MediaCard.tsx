import React, {Fragment} from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import classNames from 'classnames';
import {action, decorate, observable} from 'mobx';
import {Checkbox, CroppedText, GhostIndicator, Icon, Loader} from 'sulu-admin-bundle/components';
import MimeTypeIndicator from '../MimeTypeIndicator';
import DownloadList from './DownloadList';
import mediaCardStyles from './mediaCard.scss';

const DOWNLOAD_ICON = 'su-download';

type Props = {
    downloadCopyText: string,
    downloadText: string,
    downloadUrl: string,
    ghostLocale?: string,
    icon?: string,
    id: string | number,
    image: string | null | undefined,
    imageSizes: Array<{label: string, url: string}>,
    meta?: string,
    mimeType: string,
    onClick?: ((id: string | number, selected: boolean) => void) | null | undefined,
    onDownload?: (url: string) => void,
    onSelectionChange?: ((id: string | number, selected: boolean) => void) | null | undefined,
    selected: boolean,
    showCover: boolean,
    title: string,
};

interface MediaCardSelf {
    image: HTMLImageElement | undefined,
    downloadButtonRef: HTMLButtonElement | null | undefined,
    downloadListOpen: boolean,
    imageLoading: boolean,
    imageError: boolean,
    setDownloadButtonRef: (ref?: HTMLButtonElement | null | undefined) => void,
    openDownloadList(): void,
    closeDownloadList(): void,
    handleClick: () => void,
    handleKeypress: (event: React.KeyboardEvent<HTMLElement>) => void,
    handleHeaderClick: () => void,
    handleHeaderKeypress: (event: React.KeyboardEvent<HTMLElement>) => void,
    handleDownloadButtonClick: () => void,
    handleDownloadListClose: () => void,
    handleDownload: (url: string) => void,
    handleImageLoad: () => void,
    handleImageError: () => void,
}

const MediaCard = extendable(function MediaCard(props: Props, self: MediaCardSelf) {
    const {
        downloadCopyText,
        downloadText,
        downloadUrl,
        ghostLocale,
        icon,
        id,
        image,
        imageSizes,
        meta,
        mimeType,
        onSelectionChange,
        selected,
        title,
        showCover,
    } = props;

    const mediaCardClass = classNames(
        mediaCardStyles.mediaCard,
        {
            [mediaCardStyles.selected]: !!selected,
            [mediaCardStyles.showCover]: !!showCover,
            [mediaCardStyles.noDownloadList]: !imageSizes.length,
        }
    );
    const downloadButtonClass = classNames(
        mediaCardStyles.downloadButton,
        {
            [mediaCardStyles.active]: !!self.downloadListOpen,
        }
    );

    const mediaTitle = (
        <div className={mediaCardStyles.titleText}>
            {ghostLocale && <GhostIndicator className={mediaCardStyles.ghostIndicator} locale={ghostLocale} />}
            <CroppedText>{title}</CroppedText>
        </div>
    );

    return (
        <div className={mediaCardClass}>
            <div className={mediaCardStyles.header}>
                <div
                    className={mediaCardStyles.description}
                    onClick={self.handleHeaderClick}
                    onKeyPress={self.handleHeaderKeypress}
                    role="button"
                    tabIndex={0}
                >
                    <div className={mediaCardStyles.title}>
                        {onSelectionChange
                            ? <Checkbox
                                checked={!!selected}
                                className={mediaCardStyles.checkbox}
                                value={id}
                            >
                                {mediaTitle}
                            </Checkbox>
                            : mediaTitle
                        }
                    </div>
                    {meta &&
                        <div className={mediaCardStyles.meta}>
                            <CroppedText>{meta}</CroppedText>
                        </div>
                    }
                </div>
                {(!!imageSizes.length && !!downloadUrl && !!downloadText) &&
                    <div>
                        <button
                            className={downloadButtonClass}
                            onClick={self.handleDownloadButtonClick}
                            ref={self.setDownloadButtonRef}
                            type="button"
                        >
                            <Icon name={DOWNLOAD_ICON} />
                        </button>
                        <DownloadList
                            buttonRef={self.downloadButtonRef}
                            copyText={downloadCopyText}
                            downloadText={downloadText}
                            downloadUrl={downloadUrl}
                            imageSizes={imageSizes}
                            onClose={self.handleDownloadListClose}
                            onDownload={self.handleDownload}
                            open={self.downloadListOpen}
                        />
                    </div>
                }
            </div>
            <div
                className={mediaCardStyles.media}
                onClick={self.handleClick}
                onKeyPress={self.handleKeypress}
                role="button"
                tabIndex={0}
            >
                {image && !self.imageError
                    ? (
                        <Fragment>
                            <img alt={title} src={self.image?.src} />
                            {self.imageLoading && <Loader />}
                        </Fragment>
                    )
                    : <MimeTypeIndicator height={200} mimeType={mimeType} />
                }
                <div className={mediaCardStyles.cover}>
                    {!!icon &&
                        <Icon className={mediaCardStyles.mediaIcon} name={icon} />
                    }
                </div>
            </div>
        </div>
    );
}, {
    defaultProps: {
        downloadCopyText: '',
        imageSizes: [],
        selected: false,
        showCover: false,
    },
    setup(self) {
        self.setDownloadButtonRef = action((ref?: HTMLButtonElement | null | undefined) => {
            self.downloadButtonRef = ref;
        });

        self.handleClick = () => {
            const {
                id,
                onClick,
                selected,
            } = self.props;

            if (onClick) {
                onClick(id, !selected);
            }
        };

        self.handleKeypress = (event: React.KeyboardEvent<HTMLElement>) => {
            const {
                id,
                onClick,
                selected,
            } = self.props;

            if (!onClick) {
                return;
            }

            if (event.key === 'Enter' || event.key === ' ') {
                event.stopPropagation();
                onClick(id, !selected);
            }
        };

        self.handleHeaderClick = () => {
            const {
                id,
                selected,
                onSelectionChange,
            } = self.props;

            if (onSelectionChange) {
                onSelectionChange(id, !selected);
            }
        };

        self.handleHeaderKeypress = (event: React.KeyboardEvent<HTMLElement>) => {
            const {
                id,
                selected,
                onSelectionChange,
            } = self.props;

            if (!onSelectionChange) {
                return;
            }

            if (event.key === 'Enter' || event.key === ' ') {
                event.stopPropagation();
                onSelectionChange(id, !selected);
            }
        };

        self.handleDownloadButtonClick = () => {
            self.openDownloadList();
        };

        self.handleDownloadListClose = () => {
            self.closeDownloadList();
        };

        self.handleDownload = (url: string) => {
            const {onDownload} = self.props;

            if (onDownload) {
                onDownload(url);
                self.closeDownloadList();
            }
        };

        self.handleImageLoad = action(() => {
            self.imageLoading = false;
        });

        self.handleImageError = action(() => {
            self.imageError = true;
        });

        const {image: src} = self.props;

        if (src) {
            self.image = new Image();
            self.image.onload = self.handleImageLoad;
            self.image.onerror = self.handleImageError;
            self.image.src = src;
        } else {
            self.handleImageLoad();
        }
    },
    methods: {
        downloadListOpen: false,

        imageLoading: true,

        imageError: false,

        openDownloadList() {
            this.downloadListOpen = true;
        },

        closeDownloadList() {
            this.downloadListOpen = false;
        },
    },
});

decorate(MediaCard, {
    downloadButtonRef: observable,
    downloadListOpen: observable,
    imageLoading: observable,
    imageError: observable,
    openDownloadList: action,
    closeDownloadList: action,
});

export default MediaCard;
