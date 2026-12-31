import React, {Fragment} from 'react';
import {action, decorate, observable, reaction, toJS} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import SingleItemSelection from 'sulu-admin-bundle/components/SingleItemSelection';
import {translate} from 'sulu-admin-bundle/utils/Translator';
import SingleSelectionStore from 'sulu-admin-bundle/stores/SingleSelectionStore';
import {
    getCropImageUrl,
    getIconForDisplayOption,
    getTranslationForDisplayOption,
} from '../../utils/MediaSelectionHelper';
import SingleMediaSelectionOverlay from '../SingleMediaSelectionOverlay';
import CropOverlay from '../MediaVersionUpload/CropOverlay';
import MediaCollection from '../MediaCollection';
import MimeTypeIndicator from '../../components/MimeTypeIndicator';
import singleMediaSelectionStyle from './singleMediaSelection.scss';
import type {DisplayOption, Media} from '../../types';
import type {Value} from './types';
import type {IObservableValue} from 'mobx';

type Props = {
    classifications: Array<string>,
    className?: string,
    disabled: boolean,
    displayOptions: Array<DisplayOption>,
    formats: Array<string>,
    locale: IObservableValue<string>,
    onChange: (selectedId: Value, media?: Media | null | undefined) => void,
    onItemClick?: (itemId?: number | null | undefined, value?: Media | null | undefined) => void,
    types: Array<string>,
    valid: boolean,
    value: Value,
};

const MEDIA_RESOURCE_KEY = 'media';
const THUMBNAIL_SIZE = 'sulu-25x25';

interface SingleMediaSelectionSelf {
    singleMediaSelectionStore: SingleSelectionStore<number, Media>,
    changeDisposer: () => any,
    overlayOpen: boolean,
    cropOverlayOpen: boolean,
    openOverlay(): void,
    closeOverlay(): void,
    handleCropOverlayOpen: () => void,
    handleCropOverlayClose: () => void,
    handleRemove: () => void,
    handleOverlayOpen: () => void,
    handleOverlayClose: () => void,
    handleOverlayConfirm: (selectedMedia: Record<string, any>) => void,
    handleDisplayOptionClick: (displayOption?: DisplayOption | null | undefined) => void,
    handleItemClick: (itemId?: number | null | undefined, item?: Media | null | undefined) => void,
}

const SingleMediaSelection = extendable(function SingleMediaSelection(props: Props, self: SingleMediaSelectionSelf) {
    const {classifications, className, disabled, displayOptions, formats, locale, types, valid, value} = props;
    const {loading, item: media} = self.singleMediaSelectionStore;

    const cropImage = media && MediaCollection.editable ? getCropImageUrl(media, formats) : undefined;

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
            <SingleItemSelection
                buttons={cropImage ? [{icon: 'su-crop-pen', onClick: self.handleCropOverlayOpen}] : []}
                className={className}
                disabled={disabled}
                emptyText={translate('sulu_media.select_media_singular')}
                id={media && media.id}
                leftButton={{
                    icon: 'su-image',
                    onClick: self.handleOverlayOpen,
                }}
                loading={loading}
                onItemClick={self.handleItemClick}
                onRemove={media ? self.handleRemove : undefined}
                rightButton={rightButton}
                valid={valid}
                value={media || undefined}
            >
                {media &&
                    <div className={singleMediaSelectionStyle.mediaItem}>
                        {media.thumbnails && media.thumbnails[THUMBNAIL_SIZE]
                            ? <img
                                alt={media.title}
                                className={singleMediaSelectionStyle.thumbnailImage}
                                src={media.thumbnails[THUMBNAIL_SIZE]}
                            />
                            : <MimeTypeIndicator
                                height={19}
                                iconSize={14}
                                mimeType={media.mimeType}
                                width={19}
                            />
                        }
                        <div className={singleMediaSelectionStyle.mediaTitle}>{media.title}</div>
                    </div>
                }
            </SingleItemSelection>
            <SingleMediaSelectionOverlay
                classifications={classifications}
                excludedIds={media ? [media.id] : []}
                locale={locale}
                onClose={self.handleOverlayClose}
                onConfirm={self.handleOverlayConfirm}
                open={self.overlayOpen}
                types={types}
            />
            {media && cropImage && self.cropOverlayOpen &&
                <CropOverlay
                    formats={formats}
                    id={media.id}
                    image={cropImage}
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
        types: [],
        valid: true,
        value: {displayOption: undefined, id: undefined},
    },
    setup(self) {
        self.cropOverlayOpen = false;

        self.handleCropOverlayOpen = action(() => {
            self.cropOverlayOpen = true;
        });

        self.handleCropOverlayClose = action(() => {
            self.cropOverlayOpen = false;
        });

        self.handleRemove = () => {
            self.singleMediaSelectionStore.clear();
        };

        self.handleOverlayOpen = () => {
            self.openOverlay();
        };

        self.handleOverlayClose = () => {
            self.closeOverlay();
        };

        self.handleOverlayConfirm = (selectedMedia: Record<string, any>) => {
            self.singleMediaSelectionStore.set(selectedMedia as Media);
            self.closeOverlay();
        };

        self.handleDisplayOptionClick = (displayOption?: DisplayOption | null | undefined) => {
            const {onChange, value} = self.props;

            onChange({...value, displayOption});
        };

        self.handleItemClick = (itemId?: number | null | undefined, item?: Media | null | undefined) => {
            const {onItemClick} = self.props;

            if (!onItemClick) {
                return;
            }

            onItemClick(itemId, item);
        };

        const {locale, value} = self.props;

        self.singleMediaSelectionStore = new SingleSelectionStore(MEDIA_RESOURCE_KEY, value.id, locale);
        self.changeDisposer = reaction(
            () => (self.singleMediaSelectionStore.item ? self.singleMediaSelectionStore.item.id : undefined),
            (loadedMediaId?: number | null | undefined) => {
                const {onChange, value} = self.props;

                if (value.id !== loadedMediaId) {
                    onChange({...value, id: loadedMediaId}, self.singleMediaSelectionStore.item);
                }
            }
        );
    },
    methods: {
        componentDidUpdate(prevProps: Props) {
            const newId = toJS(this.props.value.id);
            const oldId = toJS(prevProps.value.id);
            const loadedId = this.singleMediaSelectionStore.item ? this.singleMediaSelectionStore.item.id : undefined;

            if (oldId !== newId && loadedId !== newId) {
                this.singleMediaSelectionStore.loadItem(newId);
            }
        },

        overlayOpen: false,

        componentWillUnmount() {
            this.changeDisposer();
        },

        openOverlay() {
            this.overlayOpen = true;
        },

        closeOverlay() {
            this.overlayOpen = false;
        },
    },
});

decorate(SingleMediaSelection, {
    cropOverlayOpen: observable,
    overlayOpen: observable,
    openOverlay: action,
    closeOverlay: action,
});

export default SingleMediaSelection;
