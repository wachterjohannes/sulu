import React, {Fragment} from 'react';
import {action, decorate, observable, reaction, toJS} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import equals from 'fast-deep-equal';
import {CroppedText, MultiItemSelection} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import {MultiSelectionStore} from 'sulu-admin-bundle/stores';
import {
    getCropImageUrl,
    getIconForDisplayOption,
    getTranslationForDisplayOption,
} from '../../utils/MediaSelectionHelper';
import MultiMediaSelectionOverlay from '../MultiMediaSelectionOverlay';
import CropOverlay from '../MediaVersionUpload/CropOverlay';
import MediaCollection from '../MediaCollection';
import MimeTypeIndicator from '../../components/MimeTypeIndicator';
import multiMediaSelectionStyle from './multiMediaSelection.scss';
import type {DisplayOption, Media} from '../../types';
import type {IObservableValue} from 'mobx';
import type {Value} from './types';

type Props = {
    classifications: Array<string>,
    disabled: boolean,
    displayOptions: Array<DisplayOption>,
    formats: Array<string>,
    locale: IObservableValue<string>,
    onChange: (selectedIds: Value) => void,
    onItemClick?: (itemId: number, value?: Media | null | undefined) => void,
    sortable: boolean,
    types: Array<string>,
    value: Value,
};

const MEDIA_RESOURCE_KEY = 'media';
const THUMBNAIL_SIZE = 'sulu-25x25';

interface MultiMediaSelectionSelf {
    mediaSelectionStore: MultiSelectionStore<number, Media>,
    changeDisposer: () => any,
    overlayOpen: boolean,
    cropMediaId: number | undefined,
    openMediaOverlay(): void,
    closeMediaOverlay(): void,
    getLabel(itemCount: number): string,
    handleCropOverlayOpen: (mediaId: number) => void,
    handleCropOverlayClose: () => void,
    handleRemove: (mediaId: number) => void,
    handleSorted: (oldItemIndex: number, newItemIndex: number) => void,
    handleOverlayOpen: () => void,
    handleOverlayClose: () => void,
    handleOverlayConfirm: (selectedMedia: Array<Record<string, any>>) => void,
    handleDisplayOptionClick: (displayOption?: DisplayOption | null | undefined) => void,
    handleItemClick: (itemId: number, item?: Media | null | undefined) => void,
}

const MultiMediaSelection = extendable(function MultiMediaSelection(props: Props, self: MultiMediaSelectionSelf) {
    const {classifications, locale, disabled, displayOptions, formats, sortable, types, value} = props;

    const {loading, items: medias} = self.mediaSelectionStore;
    const cropMedia = medias.find((media) => media.id === self.cropMediaId);
    const cropImage = cropMedia && MediaCollection.editable ? getCropImageUrl(cropMedia, formats) : undefined;
    const label = (loading) ? '' : self.getLabel(medias.length);

    const rightButton = displayOptions.length > 0
        ? {
            icon: getIconForDisplayOption(value.displayOption),
            onClick: self.handleDisplayOptionClick,
            options: displayOptions.map((displayOption) => ({
                icon: getIconForDisplayOption(displayOption),
                label: getTranslationForDisplayOption(displayOption),
                value: displayOption,
            })),
        }
        : undefined;

    return (
        <Fragment>
            <MultiItemSelection
                disabled={!!disabled}
                label={label}
                leftButton={{
                    icon: 'su-image',
                    onClick: self.handleOverlayOpen,
                }}
                loading={loading}
                onItemClick={self.handleItemClick}
                onItemRemove={self.handleRemove}
                onItemsSorted={self.handleSorted}
                rightButton={rightButton}
                sortable={sortable}
            >
                {medias.map((media, index) => {
                    return (
                        <MultiItemSelection.Item
                            editIcon="su-crop-pen"
                            id={media.id}
                            index={index + 1}
                            key={media.id}
                            onEdit={MediaCollection.editable && getCropImageUrl(media, formats)
                                ? self.handleCropOverlayOpen
                                : undefined}
                            value={media}
                        >
                            <div className={multiMediaSelectionStyle.mediaItem}>
                                {media.thumbnails && media.thumbnails[THUMBNAIL_SIZE]
                                    ? <img
                                        alt={media.title}
                                        className={multiMediaSelectionStyle.thumbnailImage}
                                        src={media.thumbnails[THUMBNAIL_SIZE]}
                                    />
                                    : <MimeTypeIndicator
                                        height={25}
                                        iconSize={16}
                                        mimeType={media.mimeType}
                                        width={25}
                                    />
                                }
                                <div className={multiMediaSelectionStyle.mediaTitle}>
                                    <CroppedText>{media.title}</CroppedText>
                                </div>
                            </div>
                        </MultiItemSelection.Item>
                    );
                })}
            </MultiItemSelection>
            <MultiMediaSelectionOverlay
                classifications={classifications}
                excludedIds={medias.map((media) => media.id)}
                locale={locale}
                onClose={self.handleOverlayClose}
                onConfirm={self.handleOverlayConfirm}
                open={self.overlayOpen}
                types={types}
            />
            {cropMedia && cropImage &&
                <CropOverlay
                    formats={formats}
                    id={cropMedia.id}
                    image={cropImage}
                    key={cropMedia.id}
                    locale={locale.get()}
                    onClose={self.handleCropOverlayClose}
                    onConfirm={self.handleCropOverlayClose}
                    open={true}
                />
            }
        </Fragment>
    );
}, {
    defaultProps: {
        classifications: [],
        disabled: false,
        displayOptions: [],
        formats: [],
        sortable: true,
        types: [],
        value: {displayOption: undefined, ids: []},
    },
    setup(self) {
        self.cropMediaId = undefined;

        self.handleCropOverlayOpen = action((mediaId: number) => {
            self.cropMediaId = mediaId;
        });

        self.handleCropOverlayClose = action(() => {
            self.cropMediaId = undefined;
        });

        self.handleRemove = (mediaId: number) => {
            self.mediaSelectionStore.removeById(mediaId);
        };

        self.handleSorted = (oldItemIndex: number, newItemIndex: number) => {
            self.mediaSelectionStore.move(oldItemIndex, newItemIndex);
        };

        self.handleOverlayOpen = () => {
            self.openMediaOverlay();
        };

        self.handleOverlayClose = () => {
            self.closeMediaOverlay();
        };

        self.handleOverlayConfirm = (selectedMedia: Array<Record<string, any>>) => {
            self.mediaSelectionStore.set([...self.mediaSelectionStore.items, ...selectedMedia as Array<Media>]);
            self.closeMediaOverlay();
        };

        self.handleDisplayOptionClick = (displayOption?: DisplayOption | null | undefined) => {
            const {onChange, value} = self.props;

            onChange({...value, displayOption});
        };

        self.handleItemClick = (itemId: number, item?: Media | null | undefined) => {
            const {onItemClick} = self.props;

            if (!onItemClick) {
                return;
            }

            onItemClick(itemId, item);
        };

        const {locale, value} = self.props;

        self.mediaSelectionStore = new MultiSelectionStore(MEDIA_RESOURCE_KEY, value.ids, locale);
        self.changeDisposer = reaction(
            () => (self.mediaSelectionStore.items.map((item) => item.id)),
            (loadedMediaIds: Array<number>) => {
                const {onChange, value} = self.props;

                if (!equals(toJS(value.ids), toJS(loadedMediaIds))) {
                    onChange({...value, ids: loadedMediaIds});
                }
            }
        );
    },
    methods: {
        componentDidUpdate() {
            const newSelectedIds = toJS(this.props.value.ids);
            const loadedSelectedIds = toJS(this.mediaSelectionStore.items.map((item) => item.id));

            newSelectedIds.sort();
            loadedSelectedIds.sort();
            if (!equals(newSelectedIds, loadedSelectedIds)) {
                this.mediaSelectionStore.loadItems(newSelectedIds);
            }
        },

        overlayOpen: false,

        componentWillUnmount() {
            this.changeDisposer();
        },

        openMediaOverlay() {
            this.overlayOpen = true;
        },

        closeMediaOverlay() {
            this.overlayOpen = false;
        },

        getLabel(itemCount: number) {
            if (itemCount === 1) {
                return `1 ${translate('sulu_media.media_selected_singular')}`;
            } else if (itemCount > 1) {
                return `${itemCount} ${translate('sulu_media.media_selected_plural')}`;
            }

            return translate('sulu_media.select_media_plural');
        },
    },
});

decorate(MultiMediaSelection, {
    cropMediaId: observable,
    overlayOpen: observable,
    openMediaOverlay: action,
    closeMediaOverlay: action,
});

export default MultiMediaSelection;
