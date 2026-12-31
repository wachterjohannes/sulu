import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import userStore from 'sulu-admin-bundle/stores/userStore';
import {observable} from 'mobx';
import MediaUploadStore from '../../../stores/MediaUploadStore';
import SingleMediaUploadComponent from '../../SingleMediaUpload';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {Media} from '../../../types';

interface SingleMediaUploadSelf {
    mediaUploadStore: MediaUploadStore,
    handleUploadComplete: (media: Media) => void,
}

export default extendable(function SingleMediaUpload(props: FieldTypeProps<Media>, self: SingleMediaUploadSelf) {
    const {
        disabled,
        schemaOptions: {
            collection_id: {
                value: collectionId,
            } = {},
            empty_icon: {
                value: emptyIcon,
            } = {},
            image_size: {
                value: imageSize,
            } = {},
            skin: {
                value: skin,
            } = {value: 'default'},
            upload_text: uploadText,
        } = {},
    } = props;

    if (typeof collectionId !== 'number') {
        throw new Error('The "collection_id" schema option is mandatory and must a number!');
    }

    if (typeof emptyIcon !== 'undefined' && typeof emptyIcon !== 'string') {
        throw new Error('The "empty_icon" schema option must be a string!');
    }

    if (typeof imageSize !== 'undefined' && typeof imageSize !== 'string') {
        throw new Error('The "image_size" schema option must be a string!');
    }

    if (skin !== 'default' && skin !== 'round') {
        throw new Error('The "skin" schema option must either be "default" or "round"!');
    }

    return (
        <SingleMediaUploadComponent
            collectionId={collectionId}
            disabled={!!disabled}
            emptyIcon={emptyIcon}
            imageSize={imageSize}
            mediaUploadStore={self.mediaUploadStore}
            onUploadComplete={self.handleUploadComplete}
            skin={skin}
            uploadText={uploadText && uploadText.infoText}
        />
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleUploadComplete = (media: Media) => {
            const {onChange, onFinish} = self.props;

            onChange(media);
            onFinish();
        };

        const {formInspector, value} = self.props;
        const locale = formInspector.locale ? formInspector.locale : observable.box(userStore.contentLocale);

        self.mediaUploadStore = new MediaUploadStore(value, locale);
    },
});
