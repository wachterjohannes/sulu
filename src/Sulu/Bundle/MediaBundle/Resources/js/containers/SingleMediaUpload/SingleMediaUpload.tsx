import React, {Fragment} from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Button, Dialog} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import {ERROR_CODE_REFERENCING_RESOURCES_FOUND} from 'sulu-admin-bundle/constants';
import DeleteReferencedResourceDialog from 'sulu-admin-bundle/containers/DeleteReferencedResourceDialog';
import SingleMediaDropzone from '../../components/SingleMediaDropzone';
import MediaUploadStore from '../../stores/MediaUploadStore';
import singleMediaUploadStyles from './singleMediaUpload.scss';
import type {Media} from '../../types';
import type {ReferencingResourcesData} from 'sulu-admin-bundle/types';

type Props = {
    collectionId?: number,
    deletable: boolean,
    disabled: boolean,
    downloadable: boolean,
    emptyIcon?: string,
    imageSize: string,
    mediaUploadStore: MediaUploadStore,
    onUploadComplete?: (media: Media) => void,
    skin: 'default' | 'round',
    uploadText: string | null | undefined,
};

interface SingleMediaUploadSelf {
    showDeleteDialog: boolean,
    deleting: boolean,
    referencingResourcesData: ReferencingResourcesData | null | undefined,
    readonly errorMessage: string | null | undefined,
    handleMediaDrop: (file: File) => void,
    handleDownloadMediaClick: () => void,
    handleDeleteMediaClick: () => void,
    handleDeleteDialogCancelClick: () => void,
    handleDeleteDialogConfirmClick: () => void,
    handleReferencedResourceDialogCancel: () => void,
    handleReferencedResourceDialogConfirm: () => void,
    delete: (options?: {force?: boolean}) => void,
    callUploadComplete: (media: Media) => void,
}

const SingleMediaUpload = extendable(function SingleMediaUpload(props: Props, self: SingleMediaUploadSelf) {
    const {
        deletable,
        disabled,
        downloadable,
        emptyIcon,
        mediaUploadStore,
        imageSize,
        skin,
        uploadText,
    } = props;

    const {
        mimeType,
        progress,
        uploading,
    } = mediaUploadStore;

    return (
        <Fragment>
            <SingleMediaDropzone
                disabled={disabled}
                emptyIcon={emptyIcon}
                errorText={self.errorMessage}
                image={mediaUploadStore.getThumbnail(imageSize)}
                mimeType={mimeType}
                onDrop={self.handleMediaDrop}
                progress={progress}
                skin={skin}
                uploading={uploading}
                uploadText={uploadText}
            />
            {mediaUploadStore.id && !disabled &&
                <div className={singleMediaUploadStyles.buttons}>
                    {downloadable &&
                        <Button
                            icon="su-download"
                            onClick={self.handleDownloadMediaClick}
                            skin="link"
                        >
                            {translate('sulu_media.download_media')}
                        </Button>
                    }
                    {deletable &&
                        <Button
                            icon="su-trash-alt"
                            onClick={self.handleDeleteMediaClick}
                            skin="link"
                        >
                            {translate('sulu_media.delete_media')}
                        </Button>
                    }
                </div>
            }
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmLoading={self.deleting}
                confirmText={translate('sulu_admin.ok')}
                onCancel={self.handleDeleteDialogCancelClick}
                onConfirm={self.handleDeleteDialogConfirmClick}
                open={self.showDeleteDialog}
                title={translate('sulu_media.delete_media_warning_title')}
            >
                {translate('sulu_media.delete_media_warning_text')}
            </Dialog>
            {self.referencingResourcesData &&
                <DeleteReferencedResourceDialog
                    confirmLoading={self.deleting}
                    onCancel={self.handleReferencedResourceDialogCancel}
                    onConfirm={self.handleReferencedResourceDialogConfirm}
                    referencingResourcesData={self.referencingResourcesData}
                />
            }
        </Fragment>
    );
}, {
    defaultProps: {
        deletable: true,
        disabled: false,
        downloadable: true,
        imageSize: 'sulu-400x400',
        skin: 'default',
    },
    setup(self) {
        self.handleMediaDrop = (file: File) => {
            const {
                collectionId,
                mediaUploadStore,
            } = self.props;

            if (mediaUploadStore.id) {
                mediaUploadStore.update(file)
                    .then(self.callUploadComplete);
            } else if (collectionId) {
                mediaUploadStore.create(collectionId, file)
                    .then(self.callUploadComplete);
            }
        };

        self.handleDownloadMediaClick = action(() => {
            const {downloadUrl} = self.props.mediaUploadStore;

            if (downloadUrl) {
                window.location.assign(downloadUrl);
            }
        });

        self.handleDeleteMediaClick = action(() => {
            self.showDeleteDialog = true;
        });

        self.handleDeleteDialogCancelClick = action(() => {
            self.showDeleteDialog = false;
        });

        self.handleDeleteDialogConfirmClick = action(() => {
            self.delete();
        });

        self.handleReferencedResourceDialogCancel = action(() => {
            self.referencingResourcesData = undefined;
        });

        self.handleReferencedResourceDialogConfirm = action(() => {
            self.delete({force: true});
        });

        self.delete = action((options: {force?: boolean} = {}) => {
            self.deleting = true;
            self.props.mediaUploadStore.delete(options)
                .then(action((media) => {
                    self.callUploadComplete(media);
                    self.deleting = false;
                    self.showDeleteDialog = false;
                    self.referencingResourcesData = undefined;
                }))
                .catch(action((error) => {
                    self.deleting = false;
                    self.showDeleteDialog = false;
                    self.referencingResourcesData = undefined;

                    if (error.status !== 409) {
                        // shown by the dropzone
                        return;
                    }

                    return error.json().then(action((data) => {
                        if (data.code !== ERROR_CODE_REFERENCING_RESOURCES_FOUND) {
                            return;
                        }

                        self.referencingResourcesData = {
                            resource: data.resource,
                            referencingResources: data.referencingResources,
                            referencingResourcesCount: data.referencingResourcesCount,
                        };
                    }));
                }));
        });

        self.callUploadComplete = (media: Media) => {
            const {onUploadComplete} = self.props;

            if (onUploadComplete) {
                onUploadComplete(media);
            }
        };

        const {
            collectionId,
            mediaUploadStore,
        } = self.props;

        if (!mediaUploadStore.media && !collectionId) {
            throw new Error('If a new item is supposed to be uploaded a "collectionId" is required!');
        }
    },
    methods: {
        showDeleteDialog: false,

        deleting: false,

        get errorMessage(): string | null | undefined {
            const error = this.props.mediaUploadStore.error;

            if (!error) {
                return undefined;
            }

            return error.detail || error.title || translate('sulu_media.upload_server_error');
        },
    },
});

decorate(SingleMediaUpload, {
    showDeleteDialog: observable,
    deleting: observable,
    referencingResourcesData: observable,
    errorMessage: computed,
});

export default SingleMediaUpload;
