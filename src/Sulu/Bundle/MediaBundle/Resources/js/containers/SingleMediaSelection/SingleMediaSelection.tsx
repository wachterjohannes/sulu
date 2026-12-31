import React, {Fragment} from 'react';
import {action, decorate, observable, reaction, toJS} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import SingleItemSelection from 'sulu-admin-bundle/components/SingleItemSelection';
import {translate} from 'sulu-admin-bundle/utils/Translator';
import SingleSelectionStore from 'sulu-admin-bundle/stores/SingleSelectionStore';
import {getIconForDisplayOption, getTranslationForDisplayOption} from '../../utils/MediaSelectionHelper';
import SingleMediaSelectionOverlay from '../SingleMediaSelectionOverlay';
import MimeTypeIndicator from '../../components/MimeTypeIndicator';
import singleMediaSelectionStyle from './singleMediaSelection.scss';
import type {DisplayOption, Media} from '../../types';
import type {Value} from './types';
import type {IObservableValue} from 'mobx';

type Props = {
    className?: string,
    disabled: boolean,
    displayOptions: Array<DisplayOption>,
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
    openOverlay(): void,
    closeOverlay(): void,
    handleRemove: () => void,
    handleOverlayOpen: () => void,
    handleOverlayClose: () => void,
    handleOverlayConfirm: (selectedMedia: Record<string, any>) => void,
    handleDisplayOptionClick: (displayOption?: DisplayOption | null | undefined) => void,
    handleItemClick: (itemId?: number | null | undefined, item?: Media | null | undefined) => void,
}

const SingleMediaSelection = extendable(function SingleMediaSelection(props: Props, self: SingleMediaSelectionSelf) {
    const {className, disabled, displayOptions, locale, types, valid, value} = props;
    const {loading, item: media} = self.singleMediaSelectionStore;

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
                excludedIds={media ? [media.id] : []}
                locale={locale}
                onClose={self.handleOverlayClose}
                onConfirm={self.handleOverlayConfirm}
                open={self.overlayOpen}
                types={types}
            />
        </Fragment>
    );
}, {
    defaultProps: {
        disabled: false,
        displayOptions: [],
        types: [],
        valid: true,
        value: {displayOption: undefined, id: undefined},
    },
    setup(self) {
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
    overlayOpen: observable,
    openOverlay: action,
    closeOverlay: action,
});

export default SingleMediaSelection;
