import React, {Fragment} from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Observer} from 'mobx-react';
import {action, decorate, observable} from 'mobx';
import classNames from 'classnames';
import Dropzone from 'sulu-admin-bundle/components/Dropzone';
import {CircularProgressbar, Icon, Loader} from 'sulu-admin-bundle/components';
import MimeTypeIndicator from '../MimeTypeIndicator';
import singleMediaDropzoneStyles from './singleMediaDropzone.scss';

const UPLOAD_ICON = 'su-upload';

type Props = {
    accept?: string,
    disabled: boolean,
    emptyIcon: string,
    errorText?: string | null | undefined,
    image: string | null | undefined,
    mimeType: string | null | undefined,
    onDrop: (data: File) => void,
    progress: number,
    skin: 'default' | 'round',
    uploading: boolean,
    uploadText?: string | null | undefined,
};

interface SingleMediaDropzoneSelf {
    image: HTMLImageElement,
    uploadIndicatorVisibility: boolean,
    imageLoading: boolean,
    imageError: boolean,
    preloadImage(): void,
    handleImageLoad: () => void,
    setUploadIndicatorVisibility(visibility: boolean): void,
    handleDrop: (files: Array<File>) => void,
    handleDragEnter: () => void,
    handleDragLeave: () => void,
    handleImageError: () => void,
}

const SingleMediaDropzone = extendable(function SingleMediaDropzone(props: Props, self: SingleMediaDropzoneSelf) {
    const {
        accept,
        disabled,
        emptyIcon,
        errorText,
        image,
        mimeType,
        progress,
        skin,
        uploading,
        uploadText,
    } = props;

    const mediaContainerClass = classNames(
        singleMediaDropzoneStyles.mediaContainer,
        singleMediaDropzoneStyles[skin],
        {
            [singleMediaDropzoneStyles.showUploadIndicator]: self.uploadIndicatorVisibility,
            [singleMediaDropzoneStyles.disabled]: disabled,
        }
    );

    return (
        <>
            <Dropzone
                accept={accept ? {[accept]: []} : undefined}
                disabled={disabled}
                multiple={false}
                noClick={uploading}
                onDragEnter={self.handleDragEnter}
                onDragLeave={self.handleDragLeave}
                onDrop={self.handleDrop}
            >
                {({getInputProps, getRootProps}) => (
                    <Observer>
                        {() => (
                            <div {...getRootProps({className: mediaContainerClass})}>
                                {image && !self.imageError &&
                                    <Fragment>
                                        <img
                                            className={singleMediaDropzoneStyles.thumbnail}
                                            key={image}
                                            src={image}
                                        />
                                        {self.imageLoading && <Loader />}
                                    </Fragment>
                                }
                                {(!image || self.imageError) && mimeType &&
                                    <div className={singleMediaDropzoneStyles.mimeTypeIndicator}>
                                        <MimeTypeIndicator iconSize={100} mimeType={mimeType} />
                                    </div>
                                }
                                {!image && !mimeType &&
                                    <div className={singleMediaDropzoneStyles.emptyIndicator}>
                                        <Icon name={emptyIcon} />
                                    </div>
                                }

                                {!uploading
                                    ? <div className={singleMediaDropzoneStyles.uploadIndicatorContainer}>
                                        <div className={singleMediaDropzoneStyles.uploadIndicator}>
                                            <div>
                                                <Icon
                                                    className={singleMediaDropzoneStyles.uploadIcon}
                                                    name={UPLOAD_ICON}
                                                />
                                                {uploadText &&
                                                    <div className={singleMediaDropzoneStyles.uploadInfoText}>
                                                        {uploadText}
                                                    </div>
                                                }
                                            </div>
                                        </div>
                                    </div>
                                    : <div className={singleMediaDropzoneStyles.progressbar}>
                                        <CircularProgressbar
                                            percentage={progress}
                                            size={200}
                                        />
                                    </div>
                                }
                                <input {...getInputProps()} />
                            </div>
                        )}
                    </Observer>
                )}
            </Dropzone>
            {errorText && (
                <div className={singleMediaDropzoneStyles.errorText}>{errorText}</div>
            )}
        </>
    );
}, {
    defaultProps: {
        accept: undefined,
        disabled: false,
        emptyIcon: 'su-image',
        mimeType: '',
        progress: 0,
        skin: 'default',
        uploading: false,
    },
    setup(self) {
        self.handleImageLoad = action(() => {
            self.imageLoading = false;
            self.imageError = false;
        });

        self.handleDrop = (files: Array<File>) => {
            const file = files[0];

            self.props.onDrop(file);
            self.setUploadIndicatorVisibility(false);
        };

        self.handleDragEnter = () => {
            self.setUploadIndicatorVisibility(true);
        };

        self.handleDragLeave = () => {
            self.setUploadIndicatorVisibility(false);
        };

        self.handleImageError = action(() => {
            self.imageError = true;
        });
    },
    methods: {
        componentDidUpdate(prevProps: Props) {
            if (this.props.image !== prevProps.image) {
                this.preloadImage();
            }
        },

        imageLoading: false,

        imageError: false,

        componentDidMount() {
            this.preloadImage();
        },

        preloadImage() {
            const {image: src} = this.props;

            if (src) {
                this.imageLoading = true;

                this.image = new Image();
                this.image.onerror = this.handleImageError;
                this.image.onload = this.handleImageLoad;
                this.image.src = src;
            } else {
                this.handleImageLoad();
            }
        },

        setUploadIndicatorVisibility(visibility: boolean) {
            this.uploadIndicatorVisibility = visibility;
        },
    },
});

decorate(SingleMediaDropzone, {
    uploadIndicatorVisibility: observable,
    imageLoading: observable,
    imageError: observable,
    preloadImage: action,
    setUploadIndicatorVisibility: action,
});

export default SingleMediaDropzone;
