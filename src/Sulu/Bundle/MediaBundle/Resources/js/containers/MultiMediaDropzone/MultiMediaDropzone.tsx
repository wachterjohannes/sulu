import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Observer} from 'mobx-react';
import {action, decorate, observable} from 'mobx';
import Dropzone from 'sulu-admin-bundle/components/Dropzone';
import {SingleListOverlay} from 'sulu-admin-bundle/containers';
import {translate} from 'sulu-admin-bundle/utils/Translator';
import classNames from 'classnames';
import MediaUploadStore from '../../stores/MediaUploadStore';
import MediaItem from './MediaItem';
import DropzoneOverlay from './DropzoneOverlay';
import dropzoneStyles from './dropzone.scss';
import type {IObservableValue} from 'mobx';
import type {ComponentRef, ReactNode} from 'react';

const COLLECTIONS_RESOURCE_KEY = 'collections';

type Props = {
    accept?: string,
    children: ReactNode,
    className?: string,
    collectionId: string | null | undefined | number,
    disabled: boolean,
    locale: IObservableValue<string>,
    onClose: () => void,
    onOpen: () => void,
    onUpload: (media: Array<Record<string, any>>) => void,
    onUploadError: (errors: Array<Record<string, any>>) => void,
    open: boolean,
};

interface MultiMediaDropzoneSelf {
    dropzoneRef: ComponentRef<typeof Dropzone> | null,
    filesScheduledForUpload: Array<File>,
    mediaUploadStores: Array<MediaUploadStore>,
    setDropzoneRef: (ref: ComponentRef<typeof Dropzone> | null) => void,
    addMediaUploadStore(mediaUploadStore: MediaUploadStore): void,
    destroyMediaUploadStores(): void,
    createMediaItems(): Array<any>,
    uploadFiles: (files: Array<File>, collectionId: string | number) => void,
    handleDragEnter: () => void,
    handleDragLeave: () => void,
    handleDropzoneOverlayClose: () => void,
    handleDrop: (files: Array<File>) => void,
    handleDropzoneOverlayClick: () => void,
    handleSelectCollectionOverlayClose: () => void,
    handleSelectCollectionOverlayConfirm: (collection: Record<string, any>) => void,
}

const MultiMediaDropzone = extendable(function MultiMediaDropzone(props: Props, self: MultiMediaDropzoneSelf) {
    const {accept, children, className, disabled, locale, open} = props;

    const dropzoneClass = classNames(
        dropzoneStyles.dropzone,
        className
    );

    return (
        <>
            <Dropzone
                accept={accept ? {[accept]: []} : undefined}
                disabled={disabled}
                noClick={true}
                onDragEnter={self.handleDragEnter}
                onDrop={self.handleDrop}
                ref={self.setDropzoneRef}
            >
                {({getInputProps, getRootProps}) => (
                    <Observer>
                        {() => (
                            <div {...getRootProps({className: dropzoneClass})}>
                                {children}
                                <input {...getInputProps()} />
                                <DropzoneOverlay
                                    onClick={self.handleDropzoneOverlayClick}
                                    onClose={self.handleDropzoneOverlayClose}
                                    onDragLeave={self.handleDragLeave}
                                    open={open}
                                >
                                    {self.createMediaItems()}
                                </DropzoneOverlay>
                            </div>
                        )}
                    </Observer>
                )}
            </Dropzone>
            <SingleListOverlay
                adapter="column_list"
                clearSelectionOnClose={true}
                itemDisabledCondition="!!locked || (_permissions && !_permissions.add)"
                listKey={COLLECTIONS_RESOURCE_KEY}
                locale={locale}
                onClose={self.handleSelectCollectionOverlayClose}
                onConfirm={self.handleSelectCollectionOverlayConfirm}
                open={self.filesScheduledForUpload.length > 0}
                resourceKey={COLLECTIONS_RESOURCE_KEY}
                title={translate('sulu_media.select_collection_for_upload')}
            />
        </>
    );
}, {
    defaultProps: {
        accept: undefined,
        disabled: false,
    },
    setup(self) {
        self.filesScheduledForUpload = [];
        self.mediaUploadStores = [];

        self.setDropzoneRef = (ref: ComponentRef<typeof Dropzone> | null) => {
            self.dropzoneRef = ref;
        };

        self.uploadFiles = (files: Array<File>, collectionId: string | number) => {
            const {
                locale,
                onClose,
                onUpload,
                onUploadError,
            } = self.props;
            const uploadPromises: Array<Promise<any>> = [];

            files.forEach((file) => {
                const mediaUploadStore = new MediaUploadStore(undefined, locale);
                const uploadPromise = mediaUploadStore.create(collectionId, file);

                uploadPromises.push(uploadPromise);
                self.addMediaUploadStore(mediaUploadStore);
            });

            return Promise.allSettled(uploadPromises).then((results) => {
                const uploadedMedias: Array<Record<string, any>> = [];
                const errorResponses: Array<Record<string, any>> = [];

                results.forEach((result) => {
                    if (result.status === 'fulfilled') {
                        uploadedMedias.push(result.value);
                    } else {
                        errorResponses.push(result.reason);
                    }
                });

                if (errorResponses.length === 0) {
                    onUpload(uploadedMedias);
                } else {
                    onUploadError(errorResponses);
                }

                setTimeout(() => {
                    onClose();
                    self.destroyMediaUploadStores();
                }, 1000);
            });
        };

        self.handleDragEnter = () => {
            self.props.onOpen();
        };

        self.handleDragLeave = () => {
            self.props.onClose();
        };

        self.handleDropzoneOverlayClose = () => {
            self.props.onClose();
        };

        self.handleDrop = action((files: Array<File>) => {
            const {collectionId} = self.props;

            if (collectionId) {
                self.uploadFiles(files, collectionId);
            } else {
                self.filesScheduledForUpload = files;
            }
        });

        self.handleDropzoneOverlayClick = () => {
            self.dropzoneRef?.open();
        };

        self.handleSelectCollectionOverlayClose = action(() => {
            self.filesScheduledForUpload = [];
            self.props.onClose();
        });

        self.handleSelectCollectionOverlayConfirm = action((collection: Record<string, any>) => {
            self.uploadFiles(self.filesScheduledForUpload, collection.id);
            self.filesScheduledForUpload = [];
        });
    },
    methods: {
        addMediaUploadStore(mediaUploadStore: MediaUploadStore) {
            this.mediaUploadStores.push(mediaUploadStore);
        },

        destroyMediaUploadStores() {
            this.mediaUploadStores = [];
        },

        createMediaItems(): Array<any> {
            return this.mediaUploadStores.map((mediaUploadStore, index) => (
                <MediaItem key={index} store={mediaUploadStore} />
            ));
        },
    },
});

decorate(MultiMediaDropzone, {
    filesScheduledForUpload: observable,
    mediaUploadStores: observable,
    addMediaUploadStore: action,
    destroyMediaUploadStores: action,
});

export default MultiMediaDropzone;
