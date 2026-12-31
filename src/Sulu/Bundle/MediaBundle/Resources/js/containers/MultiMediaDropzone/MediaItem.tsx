import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {CircularProgressbar} from 'sulu-admin-bundle/components';
import MediaUploadStore from '../../stores/MediaUploadStore';
import mediaItemStyles from './mediaItem.scss';

const THUMBNAIL_SIZE = 'sulu-100x100';

type Props = {
    store: MediaUploadStore,
};

export default extendable(function MediaItem({store}: Props) {
    return (
        <div className={mediaItemStyles.mediaItem}>
            {store.uploading &&
                <div className={mediaItemStyles.progressbarContainer}>
                    <CircularProgressbar
                        hidePercentageText={true}
                        percentage={store.progress}
                        size={50}
                    />
                </div>
            }
            <img src={store.getThumbnail(THUMBNAIL_SIZE) || undefined} />
        </div>
    );
});
