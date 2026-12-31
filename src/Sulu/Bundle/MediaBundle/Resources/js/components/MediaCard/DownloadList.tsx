import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Menu, Popover} from 'sulu-admin-bundle/components';
import DownloadListItem from './DownloadListItem';
import type {DownloadItemsList} from './types';

type Props = {
    buttonRef: HTMLButtonElement | null | undefined,
    copyText: string,
    downloadText: string,
    downloadUrl: string,
    imageSizes: Array<{label: string, url: string}>,
    onClose: () => void,
    onDownload: (url: string) => void,
    open: boolean,
};

interface DownloadListSelf {
    createItems(): DownloadItemsList,
    handleClose: () => void,
    handleItemDownload: (url?: string) => void,
    handleItemCopy: () => void,
}

export default extendable(function DownloadList(props: Props, self: DownloadListSelf) {
    const {
        open,
        buttonRef,
    } = props;
    const items = self.createItems();

    return (
        <Popover
            anchorElement={buttonRef}
            onClose={self.handleClose}
            open={open}
        >
            {(setPopoverRef, popoverStyle) => (
                <Menu
                    menuRef={setPopoverRef}
                    style={popoverStyle}
                >
                    {items}
                </Menu>
            )}
        </Popover>
    );
}, {
    setup(self) {
        self.handleClose = () => {
            self.props.onClose();
        };

        self.handleItemDownload = (url?: string) => {
            if (url) {
                self.props.onDownload(url);
            }
        };

        self.handleItemCopy = () => {
            self.props.onClose();
        };
    },
    methods: {
        createItems(): DownloadItemsList {
            const {
                copyText,
                imageSizes,
                downloadUrl,
                downloadText,
            } = this.props;
            const directDownloadItem = (
                <DownloadListItem
                    key="downloadlist-direct-download-item"
                    onClick={this.handleItemDownload}
                    url={downloadUrl}
                >
                    {downloadText}
                </DownloadListItem>
            );
            const divider = <Menu.Divider key="downloadlist-divider" />;
            const copyableItems = imageSizes.map((imageSize, index) => (
                <DownloadListItem
                    copyText={copyText}
                    copyUrlOnClick={true}
                    key={index}
                    onClick={this.handleItemCopy}
                    url={imageSize.url}
                >
                    {imageSize.label}
                </DownloadListItem>
            ));

            return [
                directDownloadItem,
                divider,
                copyableItems,
            ];
        },
    },
});
