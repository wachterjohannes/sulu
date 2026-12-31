import React from 'react';
import {action, computed, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import copyToClipboard from 'copy-to-clipboard';
import {Loader, Table} from 'sulu-admin-bundle/components';
import {withToolbar} from 'sulu-admin-bundle/containers';
import {ResourceStore} from 'sulu-admin-bundle/stores';
import {translate} from 'sulu-admin-bundle/utils';
import formatStore from '../../stores/formatStore';
import mediaFormatsStyles from './mediaFormats.scss';
import type {ViewProps} from 'sulu-admin-bundle/containers';
import type {ToolbarConfig} from 'sulu-admin-bundle/containers/Toolbar/types';

const COLLECTION_ROUTE = 'sulu_media.overview';

type Props = ViewProps & {
    resourceStore: ResourceStore,
    title?: string,
};

interface MediaFormatsSelf {
    copySuccessThumbnailKey: string | null | undefined | number,
    formats: Array<Record<string, any>> | null | undefined,
    readonly thumbnails: {[formatKey: string]: string},
    handleDownloadClick: (id: string | number) => void,
    handleCopyClick: (id: string | number) => void,
}

const MediaFormats = extendable(function MediaFormats(props: Props, self: MediaFormatsSelf) {
    const {formats} = self;
    const {resourceStore, title} = props;

    const buttons = [
        {
            icon: 'su-eye',
            onClick: self.handleDownloadClick,
        },
        {
            icon: 'su-copy',
            onClick: self.handleCopyClick,
        },
    ];

    return (
        <div className={mediaFormatsStyles.mediaFormats}>
            {title && <h1>{title}</h1>}
            {resourceStore.loading || !formats
                ? <Loader />
                : <Table buttons={buttons}>
                    <Table.Header>
                        <Table.HeaderCell>{translate('sulu_admin.title')}</Table.HeaderCell>
                        <Table.HeaderCell>{translate('sulu_admin.key')}</Table.HeaderCell>
                    </Table.Header>
                    <Table.Body>
                        {formats
                            .filter((format) => !format.internal)
                            .map((format: Record<string, any>) => (
                                <Table.Row
                                    buttons={
                                        self.copySuccessThumbnailKey === format.key
                                            ? [buttons[0], {icon: 'su-check', onClick: undefined}]
                                            : buttons
                                    }
                                    id={format.key}
                                    key={format.key}
                                >
                                    <Table.Cell>{format.title}</Table.Cell>
                                    <Table.Cell>{format.key}</Table.Cell>
                                </Table.Row>
                            ))
                        }
                    </Table.Body>
                </Table>
            }
        </div>
    );
}, {
    setup(self) {
        self.handleDownloadClick = (id: string | number) => {
            window.open(self.thumbnails[id] + '&inline=1');
        };

        self.handleCopyClick = action((id: string | number) => {
            copyToClipboard(window.location.origin + self.thumbnails[id]);
            self.copySuccessThumbnailKey = id;
            setTimeout(action(() => self.copySuccessThumbnailKey = undefined), 500);
        });

        const {
            router,
            resourceStore,
        } = self.props;

        const locale = resourceStore.locale;

        if (!locale) {
            throw new Error('The resourceStore for the MediaFormats must have a locale');
        }

        router.bind('locale', locale);
    },
    methods: {
        componentDidMount() {
            formatStore.loadFormats().then(action((formats) => {
                this.formats = formats;
            }));
        },

        get thumbnails(): {[formatKey: string]: string} {
            return this.props.resourceStore.data.thumbnails;
        },
    },
});

decorate(MediaFormats, {
    copySuccessThumbnailKey: observable,
    formats: observable,
    thumbnails: computed,
});

export default withToolbar(MediaFormats, function(this: MediaFormatsSelf & {props: Props}): ToolbarConfig {
    const {resourceStore, router} = this.props;
    // checked in "setup"
    const resourceLocale = resourceStore.locale!;
    const {locales} = router.route.options;
    const locale = locales
        ? {
            value: resourceLocale.get(),
            onChange: (locale) => {
                router.navigate(router.route.name, {...router.attributes, locale});
            },
            options: locales.map((locale) => ({
                value: locale,
                label: locale,
            })),
        }
        : undefined;

    return {
        locale,
        backButton: {
            onClick: () => {
                router.restore(COLLECTION_ROUTE, {locale: resourceLocale.get()});
            },
        },
    };
});
