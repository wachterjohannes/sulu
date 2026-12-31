import React from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import classNames from 'classnames';
import copyToClipboard from 'copy-to-clipboard';
import downloadListItemStyles from './downloadListItem.scss';

type Props = {
    children: string,
    copyText?: string,
    copyUrlOnClick: boolean,
    onClick: (url?: string) => void,
    url: string,
};

interface DownloadListItemSelf {
    copying: boolean,
    copyUrl(): void,
    handleCopyClick: () => void,
    handleCopySuccess: () => void,
    handleClick: () => void,
}

const DownloadListItem = extendable(function DownloadListItem(props: Props, self: DownloadListItemSelf) {
    const {
        url,
        children,
        copyText,
        copyUrlOnClick,
    } = props;
    const itemClass = classNames(
        downloadListItemStyles.item,
        {
            [downloadListItemStyles.copying]: self.copying,
        }
    );
    const content = (
        <span className={downloadListItemStyles.content}>
            {children}
            <span className={downloadListItemStyles.copyText}>
                {copyText}
            </span>
        </span>
    );

    return (
        <li
            className={itemClass}
            onAnimationEnd={self.handleClick}
        >
            {(copyUrlOnClick)
                ? <button
                    className=""
                    data-clipboard-text={url}
                    onClick={self.handleCopyClick}
                    title=""
                    type="button"
                >
                    {content}
                </button>
                : <button onClick={self.handleClick} type="button">
                    {content}
                </button>
            }
        </li>
    );
}, {
    defaultProps: {
        copyUrlOnClick: false,
    },
    setup(self) {
        self.handleCopyClick = () => {
            if (copyToClipboard(self.props.url)) {
                self.handleCopySuccess();
            }
        };

        self.handleCopySuccess = () => {
            self.copyUrl();
        };

        self.handleClick = () => {
            const {
                url,
                onClick,
            } = self.props;

            if (onClick) {
                onClick(url);
            }
        };
    },
    methods: {
        copying: false,

        copyUrl() {
            this.copying = true;
        },
    },
});

decorate(DownloadListItem, {
    copying: observable,
    copyUrl: action,
});

export default DownloadListItem;
