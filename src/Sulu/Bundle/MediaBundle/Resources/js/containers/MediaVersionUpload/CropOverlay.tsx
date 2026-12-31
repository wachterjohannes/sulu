import React, {Fragment} from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {ImageRectangleSelection, Loader, Overlay, SingleSelect} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import MediaFormatStore from '../../stores/MediaFormatStore';
import formatStore from '../../stores/formatStore';
import cropOverlayStyles from './cropOverlay.scss';
import type {MediaFormat} from '../../stores/MediaFormatStore';
import type {SelectionData} from 'sulu-admin-bundle/types';

type Props = {
    formats?: Array<string>,
    id: string | number,
    image: string,
    locale: string,
    onClose: () => void,
    onConfirm: () => void,
    open: boolean,
};

interface CropOverlaySelf {
    rawFormats: Array<Record<string, any>> | null | undefined,
    formatKey: string | null | undefined,
    changedFormatCroppings: Map<string, SelectionData>,
    dirty: boolean,
    mediaFormatStore: MediaFormatStore,
    readonly currentSelection: SelectionData | undefined,
    readonly availableFormats: Array<Record<string, any>>,
    readonly selectedFormat: Record<string, any> | undefined,
    convertSelectionToFormatOptions(selection?: SelectionData | null | undefined): MediaFormat | Record<string, never>,
    convertFormatOptionsToSelection(formatOption?: MediaFormat | null | undefined): SelectionData | undefined,
    handleClose: () => void,
    handleConfirm: () => void,
    handleFormatChange: (formatKey: string) => void,
    handleSelectionChange: (currentSelection: SelectionData) => void,
}

const CropOverlay = extendable(function CropOverlay(props: Props, self: CropOverlaySelf) {
    const {availableFormats, mediaFormatStore, selectedFormat} = self;
    const {image, open} = props;

    return (
        <Overlay
            confirmDisabled={self.changedFormatCroppings.size <= 0}
            confirmLoading={self.mediaFormatStore.saving}
            confirmText={translate('sulu_admin.save')}
            onClose={self.handleClose}
            onConfirm={self.handleConfirm}
            open={open}
            size="large"
            title={translate('sulu_media.define_crops')}
        >
            {availableFormats
                ? <div className={cropOverlayStyles.cropOverlayContainer}>
                    {self.rawFormats && availableFormats.length === 0
                        ? <p>{translate('sulu_media.no_crop_formats')}</p>
                        : <div className={cropOverlayStyles.formatSelect}>
                            <SingleSelect onChange={self.handleFormatChange} value={self.formatKey}>
                                {availableFormats.map((format) => (
                                    <SingleSelect.Option key={format.key} value={format.key}>
                                        {format.title +
                                            (mediaFormatStore.getFormatOptions(format.key)
                                                ? ' (' + translate('sulu_media.cropped') + ')'
                                                : ''
                                            )
                                        }
                                    </SingleSelect.Option>
                                ))}
                            </SingleSelect>
                        </div>
                    }
                    {selectedFormat && !mediaFormatStore.loading &&
                        <Fragment>
                            <ImageRectangleSelection
                                image={image}
                                minHeight={selectedFormat.scale.y}
                                minWidth={selectedFormat.scale.x}
                                onChange={self.handleSelectionChange}
                                value={self.currentSelection}
                            />
                            <p>({translate('sulu_media.double_click_crop_and_maximize')})</p>
                        </Fragment>
                    }
                </div>
                : <Loader />
            }
        </Overlay>
    );
}, {
    setup(self) {
        self.changedFormatCroppings = new Map();

        self.handleClose = action(() => {
            self.props.onClose();
            self.changedFormatCroppings.clear();
        });

        self.handleConfirm = () => {
            const {onConfirm} = self.props;

            const formatOptions = {};
            self.changedFormatCroppings.forEach((formatOption, formatKey) => {
                formatOptions[formatKey] = self.convertSelectionToFormatOptions(formatOption);
            });

            self.mediaFormatStore.updateFormatOptions(formatOptions).then(action(() => {
                onConfirm();
                self.changedFormatCroppings.clear();
            }));
        };

        self.handleFormatChange = action((formatKey: string) => {
            self.formatKey = formatKey;
        });

        self.handleSelectionChange = action((currentSelection: SelectionData) => {
            const {formatKey} = self;

            if (!formatKey) {
                throw new Error(
                    'It is not possible to change the selection without a selected format. '
                    + 'This should not happen and is likely a bug.'
                );
            }

            self.changedFormatCroppings.set(formatKey, currentSelection);
        });

        const {id, locale} = self.props;

        self.mediaFormatStore = new MediaFormatStore(id, locale);
    },
    methods: {
        get currentSelection(): SelectionData | undefined {
            const {formatKey} = this;

            if (!formatKey) {
                return undefined;
            }

            if (this.changedFormatCroppings.has(formatKey)) {
                return this.changedFormatCroppings.get(formatKey);
            }

            return this.convertFormatOptionsToSelection(
                this.mediaFormatStore.getFormatOptions(formatKey)
            );
        },

        get availableFormats(): Array<Record<string, any>> {
            if (!this.rawFormats) {
                return [];
            }

            const {formats} = this.props;

            return this.rawFormats.filter(
                (format) => !format.internal && (!formats || formats.length === 0 || formats.includes(format.key))
            );
        },

        get selectedFormat(): Record<string, any> | undefined {
            if (!this.availableFormats) {
                throw new Error('Cannot access format as long as formats have not finished loading!');
            }

            const format = this.availableFormats.find((format) => format.key === this.formatKey);

            if (!format) {
                return undefined;
            }

            return format;
        },

        componentDidMount() {
            formatStore.loadFormats().then(action((formats) => {
                this.rawFormats = formats;
                this.formatKey = this.availableFormats.length > 0 ? this.availableFormats[0].key : undefined;
            }));
        },

        convertSelectionToFormatOptions(selection?: SelectionData | null | undefined) {
            if (!selection) {
                return {};
            }

            const cropX = Math.max(0, Math.floor(selection.left));
            const cropY = Math.max(0, Math.floor(selection.top));
            const cropRight = Math.max(cropX, Math.ceil(selection.left + selection.width));
            const cropBottom = Math.max(cropY, Math.ceil(selection.top + selection.height));

            return {
                cropX,
                cropY,
                cropWidth: cropRight - cropX,
                cropHeight: cropBottom - cropY,
            };
        },

        convertFormatOptionsToSelection(formatOption?: MediaFormat | null | undefined) {
            if (!formatOption) {
                return undefined;
            }

            return {
                left: formatOption.cropX,
                top: formatOption.cropY,
                width: formatOption.cropWidth,
                height: formatOption.cropHeight,
            };
        },
    },
});

decorate(CropOverlay, {
    rawFormats: observable,
    formatKey: observable,
    changedFormatCroppings: observable,
    dirty: observable,
    currentSelection: computed,
    availableFormats: computed,
    selectedFormat: computed,
});

export default CropOverlay;
