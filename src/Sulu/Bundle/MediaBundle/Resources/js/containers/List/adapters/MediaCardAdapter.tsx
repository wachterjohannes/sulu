import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Masonry, InfiniteScroller} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import MediaCard from '../../../components/MediaCard';
import type {ListAdapterProps} from 'sulu-admin-bundle/containers';

const THUMBNAIL_SIZE = 'sulu-240x';

type DownloadItems = Array<{label: string, url: string}>;

type Props = Omit<ListAdapterProps, 'icon' | 'showCoverWhenSelected'> & {
    icon: string,
    showCoverWhenSelected?: boolean,
};

const formatFileSize = (size: number) => {
    const megaByteThreshold = 1000000;
    const kiloByteThreshold = 1000;

    if (size > megaByteThreshold) {
        return `${(size / megaByteThreshold).toFixed(2)} MB`;
    }

    return `${(size / kiloByteThreshold).toFixed(2)} KB`;
};

interface MediaCardAdapterSelf {
    getDownloadDropdownProps(item: Record<string, any>): {
        downloadCopyText: string,
        downloadText: string,
        downloadUrl: string,
        imageSizes: DownloadItems,
        onDownload: (url: string) => void,
    },
    handleDownload: (downloadURL: string) => void,
}

const MediaCardAdapter = extendable(function MediaCardAdapter(props: Props, self: MediaCardAdapterSelf) {
    const {
        data,
        icon,
        loading,
        onItemClick,
        onItemSelectionChange,
        onPageChange,
        page,
        pageCount,
        selections,
        showCoverWhenSelected,
    } = props;

    return (
        <InfiniteScroller
            currentPage={page}
            loading={loading}
            onPageChange={onPageChange}
            totalPages={pageCount}
        >
            <Masonry>
                {data.map((item: Record<string, any>) => {
                    const meta = `${item.mimeType} ${formatFileSize(item.size)}`;
                    const downloadDropdownProps = self.getDownloadDropdownProps(item);
                    const selected = selections.includes(item.id);
                    const thumbnail = item.thumbnails ? item.thumbnails[THUMBNAIL_SIZE] : null;

                    return (
                        // TODO: Don't access properties like "title" or "ghostLocale" directly.
                        <MediaCard
                            {...downloadDropdownProps}
                            ghostLocale={item.ghostLocale}
                            icon={icon}
                            id={item.id}
                            image={thumbnail}
                            key={item.id}
                            meta={meta}
                            mimeType={item.mimeType}
                            onClick={onItemClick}
                            onSelectionChange={onItemSelectionChange}
                            selected={selected}
                            showCover={showCoverWhenSelected && selected}
                            title={item.title}
                        />
                    );
                })}
            </Masonry>
        </InfiniteScroller>
    );
}, {
    setup(self) {
        self.handleDownload = (downloadURL: string) => {
            window.location.href = downloadURL;
        };
    },
    methods: {
        getDownloadDropdownProps(item: Record<string, any>) {
            const baseURL = window.location.origin;
            const {thumbnails} = item;
            const imageSizes: DownloadItems = [];
            const adminUrl = item.adminUrl || item.url;

            imageSizes.push({
                url: baseURL + adminUrl,
                label: translate('sulu_media.copy_masterfile_url'),
            });

            imageSizes.push({
                url: baseURL + item.url,
                label: translate('sulu_media.copy_masterfile_url_website'),
            });

            if (thumbnails) {
                imageSizes.push(...Object.keys(thumbnails).map((itemKey) => {
                    return {
                        url: baseURL + item.thumbnails[itemKey],
                        label: itemKey,
                    };
                }));
            }

            return {
                imageSizes,
                onDownload: this.handleDownload,
                downloadCopyText: translate('sulu_media.copy_url'),
                downloadUrl: baseURL + adminUrl,
                downloadText: translate('sulu_media.download_masterfile'),
            };
        },
    },
    statics: {
        formatFileSize,
    },
});

export default MediaCardAdapter;
