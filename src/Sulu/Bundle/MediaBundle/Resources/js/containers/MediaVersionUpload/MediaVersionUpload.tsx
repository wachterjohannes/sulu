import React, {Fragment} from 'react';
import {action, decorate, observable, when} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Button, Dialog, FileUploadButton} from 'sulu-admin-bundle/components';
import {ResourceStore} from 'sulu-admin-bundle/stores';
import {translate} from 'sulu-admin-bundle/utils';
import MediaUploadStore from '../../stores/MediaUploadStore';
import SingleMediaUpload from '../SingleMediaUpload';
import CropOverlay from './CropOverlay';
import FocusPointOverlay from './FocusPointOverlay';
import mediaVersionUploadStyles from './mediaVersionUpload.scss';

import type {Media} from '../../types';

type Props = {
    onSuccess: (() => void) | null | undefined,
    resourceStore: ResourceStore,
};

interface MediaVersionUploadSelf {
    mediaUploadStore: MediaUploadStore,
    showFocusPointOverlay: boolean,
    showCropOverlay: boolean,
    showDeletePreviewDialog: boolean,
    deletingPreview: boolean,
    handleUploadComplete: (media: Record<string, any>) => void,
    handlePreviewUploadClick: (file: File) => void,
    handleDeletePreviewClick: () => void,
    handleDeletePreviewConfirm: () => void,
    handleDeletePreviewCancel: () => void,
    callSuccess: () => void,
    handleCropButtonClick: () => void,
    handleCropOverlayClose: () => void,
    handleCropOverlayConfirm: () => void,
    handleFocusPointButtonClick: () => void,
    handleFocusPointOverlayClose: () => void,
    handleFocusPointOverlayConfirm: () => void,
}

const MediaVersionUpload = extendable(function MediaVersionUpload(props: Props, self: MediaVersionUploadSelf) {
    if (!self.mediaUploadStore) {
        return null;
    }
    const {resourceStore} = props;

    const {
        data: {
            adminUrl,
            previewImageId,
            isImage,
            url,
        },
        id,
        locale,
    } = resourceStore;

    if (!id) {
        return null;
    }

    if (!locale) {
        throw new Error('The "MediaVersionUpload" field type only works with a locale!');
    }

    return (
        <Fragment>
            <SingleMediaUpload
                deletable={false}
                downloadable={false}
                imageSize="sulu-400x400-inset"
                mediaUploadStore={self.mediaUploadStore}
                onUploadComplete={self.handleUploadComplete}
                uploadText={translate('sulu_media.upload_new_version')}
            />
            <div className={mediaVersionUploadStyles.buttons}>
                {isImage &&
                    <Fragment>
                        <Button
                            icon="su-focus"
                            onClick={self.handleFocusPointButtonClick}
                            skin="link"
                        >
                            {translate('sulu_media.set_focus_point')}
                        </Button>
                        <Button
                            icon="su-cut"
                            onClick={self.handleCropButtonClick}
                            skin="link"
                        >
                            {translate('sulu_media.define_crops')}
                        </Button>
                    </Fragment>
                }
                {!isImage &&
                    <Fragment>
                        <FileUploadButton
                            icon="su-image"
                            onUpload={self.handlePreviewUploadClick}
                            skin="link"
                        >
                            {translate('sulu_media.upload_preview_image')}
                        </FileUploadButton>
                        <Button
                            disabled={!previewImageId}
                            icon="su-trash-alt"
                            onClick={self.handleDeletePreviewClick}
                            skin="link"
                        >
                            {translate('sulu_media.delete_preview_image')}
                        </Button>
                    </Fragment>
                }
            </div>
            <FocusPointOverlay
                onClose={self.handleFocusPointOverlayClose}
                onConfirm={self.handleFocusPointOverlayConfirm}
                open={self.showFocusPointOverlay}
                resourceStore={resourceStore}
            />
            <CropOverlay
                id={id}
                image={adminUrl ? adminUrl : url}
                locale={locale.get()}
                onClose={self.handleCropOverlayClose}
                onConfirm={self.handleCropOverlayConfirm}
                open={self.showCropOverlay}
            />
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmLoading={self.deletingPreview}
                confirmText={translate('sulu_admin.ok')}
                onCancel={self.handleDeletePreviewCancel}
                onConfirm={self.handleDeletePreviewConfirm}
                open={self.showDeletePreviewDialog}
                title={translate('sulu_media.delete_preview_image_warning_title')}
            >
                {translate('sulu_media.delete_preview_image_warning_text')}
            </Dialog>
        </Fragment>
    );
}, {
    setup(self) {
        self.handleUploadComplete = (media: Record<string, any>) => {
            self.props.resourceStore.setMultiple(media);
            self.callSuccess();
        };

        self.handlePreviewUploadClick = (file: File) => {
            self.mediaUploadStore.updatePreviewImage(file).then(self.callSuccess);
        };

        self.handleDeletePreviewClick = action(() => {
            self.showDeletePreviewDialog = true;
        });

        self.handleDeletePreviewConfirm = action(() => {
            self.deletingPreview = true;
            self.mediaUploadStore.deletePreviewImage().then(action(() => {
                self.deletingPreview = false;
                self.showDeletePreviewDialog = false;
                self.callSuccess();
            }));
        });

        self.handleDeletePreviewCancel = action(() => {
            self.showDeletePreviewDialog = false;
        });

        self.callSuccess = () => {
            const {onSuccess} = self.props;
            if (onSuccess) {
                onSuccess();
            }
        };

        self.handleCropButtonClick = action(() => {
            self.showCropOverlay = true;
        });

        self.handleCropOverlayClose = action(() => {
            self.showCropOverlay = false;
        });

        self.handleCropOverlayConfirm = action(() => {
            self.showCropOverlay = false;
            self.callSuccess();
        });

        self.handleFocusPointButtonClick = action(() => {
            self.showFocusPointOverlay = true;
        });

        self.handleFocusPointOverlayClose = action(() => {
            self.showFocusPointOverlay = false;
        });

        self.handleFocusPointOverlayConfirm = action(() => {
            self.showFocusPointOverlay = false;
            self.callSuccess();
        });

        const {resourceStore} = self.props;
        const locale = resourceStore.locale;
        if (!locale) {
            throw new Error('The resourceStore for the MediaVersionUpload must have a locale');
        }

        when(
            () => !resourceStore.loading,
            (): void => {
                self.mediaUploadStore = new MediaUploadStore(resourceStore.data as Media, locale);
            }
        );
    },
    methods: {
        showFocusPointOverlay: false,

        showCropOverlay: false,

        showDeletePreviewDialog: false,

        deletingPreview: false,
    },
});

decorate(MediaVersionUpload, {
    showFocusPointOverlay: observable,
    showCropOverlay: observable,
    showDeletePreviewDialog: observable,
    deletingPreview: observable,
});

export default MediaVersionUpload;
