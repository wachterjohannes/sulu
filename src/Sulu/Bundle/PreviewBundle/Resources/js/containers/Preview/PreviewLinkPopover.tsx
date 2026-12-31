import React from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import copyToClipboard from 'copy-to-clipboard';
import Button from 'sulu-admin-bundle/components/Button';
import {ResourceRequester} from 'sulu-admin-bundle/services';
import {transformDateForUrl} from 'sulu-admin-bundle/utils/Date';
import {translate} from 'sulu-admin-bundle/utils';
import PreviewStore from './stores/PreviewStore';
import previewLinkStyles from './preview-link.scss';
import type {PreviewLink} from './types';

type Props = {
    previewStore: PreviewStore,
};

interface PreviewLinkPopoverSelf {
    previewLink: PreviewLink | null | undefined,
    loading: boolean,
    generating: boolean,
    copying: boolean,
    loadPreviewLink(): void,
    handleGenerateClick: () => void,
    handleRevokeClick: (event: React.SyntheticEvent<HTMLButtonElement>) => void,
    handleCopyClick: () => void,
    readonly link: string,
}

const PreviewLinkPopover = extendable(function PreviewLinkPopover(props: Props, self: PreviewLinkPopoverSelf) {
    if (self.loading) {
        return null;
    }

    return (
        <div className={previewLinkStyles.container}>
            {self.previewLink && (
                <React.Fragment>
                    <div>
                        <label className={previewLinkStyles.label}>
                            {translate('sulu_preview.copy_preview_link')}
                        </label>
                        <div className={previewLinkStyles.inputContainer}>
                            <input
                                className={previewLinkStyles.input}
                                readOnly={true}
                                value={self.link}
                            />

                            <Button
                                className={previewLinkStyles.copyButton}
                                loading={self.copying}
                                onClick={self.handleCopyClick}
                                skin="primary"
                            >
                                {translate('sulu_preview.copy')}
                            </Button>
                        </div>
                    </div>
                    <div className={previewLinkStyles.revoke}>
                        <button
                            className={previewLinkStyles.revokeButton}
                            onClick={self.handleRevokeClick}
                            type="button"
                        >
                            {translate('sulu_preview.revoke')}
                        </button>
                    </div>
                </React.Fragment>
            )}
            {!self.previewLink && (
                <React.Fragment>
                    <Button
                        loading={self.generating}
                        onClick={self.handleGenerateClick}
                        skin="primary"
                    >
                        {translate('sulu_preview.generate_link')}
                    </Button>
                </React.Fragment>
            )}
        </div>
    );
}, {
    setup(self) {
        self.handleGenerateClick = action(() => {
            const {
                previewStore,
            } = self.props;

            self.generating = true;
            ResourceRequester.post('preview_links', {}, {
                action: 'generate',
                resourceKey: previewStore.resourceKey,
                resourceId: previewStore.id,
                locale: previewStore.locale,
                webspaceKey: previewStore.webspace,
                segmentKey: previewStore.segment,
                targetGroupId: previewStore.targetGroup,
                dateTime: previewStore.dateTime && transformDateForUrl(previewStore.dateTime),
            }).then(action((previewLink) => {
                self.previewLink = previewLink;
            })).finally(action(() => self.generating = false));
        });

        self.handleRevokeClick = (event: React.SyntheticEvent<HTMLButtonElement>) => {
            event.preventDefault();

            const {
                previewStore,
            } = self.props;

            ResourceRequester.post('preview_links', {}, {
                action: 'revoke',
                resourceKey: previewStore.resourceKey,
                resourceId: previewStore.id,
                locale: previewStore.locale,
            }).then(action(() => {
                self.previewLink = null;
            }));
        };

        self.handleCopyClick = action(() => {
            self.copying = true;
            setTimeout(action(() => self.copying = false), 125);

            copyToClipboard(self.link);
        });
    },
    methods: {
        loading: false,

        generating: false,

        copying: false,

        componentDidMount() {
            this.loadPreviewLink();
        },

        loadPreviewLink() {
            const {
                previewStore,
            } = this.props;

            this.loading = true;
            ResourceRequester.get('preview_links', {
                resourceKey: previewStore.resourceKey,
                resourceId: previewStore.id,
                locale: previewStore.locale,
            }).then(action((previewLink) => {
                this.previewLink = previewLink;
                this.loading = false;
            })).catch(action((error) => {
                if (error.status !== 404) {
                    return Promise.reject(error);
                }

                this.loading = false;
            }));
        },

        get link(): string {
            if (!this.previewLink) {
                return '';
            }

            return PreviewStore.endpoints['preview-link'].replace(':token', this.previewLink.token);
        },
    },
});

decorate(PreviewLinkPopover, {
    previewLink: observable,
    loading: observable,
    generating: observable,
    copying: observable,
    loadPreviewLink: action,
    link: computed,
});

export default PreviewLinkPopover;
