import React, {Fragment} from 'react';
import {action, computed, decorate, observable} from 'mobx';
import log from 'loglevel';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Dialog, Loader, Table} from 'sulu-admin-bundle/components';
import {withToolbar} from 'sulu-admin-bundle/containers';
import {ResourceStore} from 'sulu-admin-bundle/stores';
import {ResourceRequester} from 'sulu-admin-bundle/services';
import {translate} from 'sulu-admin-bundle/utils';
import mediaHistoryStyles from './mediaHistory.scss';
import type {ViewProps} from 'sulu-admin-bundle/containers';
import type {ToolbarConfig} from 'sulu-admin-bundle/containers/Toolbar/types';
import type {IObservableValue} from 'mobx';

const COLLECTION_ROUTE = 'sulu_media.overview';

type Props = ViewProps & {
    resourceStore: ResourceStore,
    title?: string,
};

interface MediaHistorySelf {
    deleteId: string | null | undefined | number,
    deleting: boolean,
    showSuccess: IObservableValue<boolean>,
    readonly versions: Array<Record<string, any>>,
    handleShowClick: (id: string | number) => void,
    handleDeleteClick: (version: string | number) => void,
    handleDeleteCancel: () => void,
    handleDeleteConfirm: () => void,
}

/**
 * @deprecated
 */
const MediaHistory = extendable(function MediaHistory(props: Props, self: MediaHistorySelf) {
    const {resourceStore, title} = props;

    const viewButton = {
        icon: 'su-eye',
        onClick: self.handleShowClick,
    };

    const deleteButton = {
        icon: 'su-trash-alt',
        onClick: self.handleDeleteClick,
    };

    return (
        <Fragment>
            <div className={mediaHistoryStyles.mediaHistory}>
                {title && <h1>{title}</h1>}
                {resourceStore.loading
                    ? <Loader />
                    : <Table>
                        <Table.Header buttons={[viewButton, deleteButton]}>
                            <Table.HeaderCell>{translate('sulu_media.version')}</Table.HeaderCell>
                            <Table.HeaderCell>{translate('sulu_admin.created')}</Table.HeaderCell>
                        </Table.Header>
                        <Table.Body>
                            {self.versions.reverse().map((version: Record<string, any>) => (
                                <Table.Row
                                    buttons={[
                                        viewButton,
                                        version.version === resourceStore.data.version
                                            ? {...deleteButton, icon: 'su-lock', disabled: true}
                                            : deleteButton,
                                    ]}
                                    id={version.version}
                                    key={version.version}
                                >
                                    <Table.Cell>{translate('sulu_media.version')} {version.version}</Table.Cell>
                                    <Table.Cell>{(new Date(version.created)).toLocaleString()}</Table.Cell>
                                </Table.Row>
                            ))}
                        </Table.Body>
                    </Table>
                }
            </div>
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmLoading={self.deleting}
                confirmText={translate('sulu_admin.ok')}
                onCancel={self.handleDeleteCancel}
                onConfirm={self.handleDeleteConfirm}
                open={!!self.deleteId}
                title={translate('sulu_admin.delete_warning_title')}
            >
                {translate('sulu_admin.delete_warning_text')}
            </Dialog>
        </Fragment>
    );
}, {
    setup(self) {
        log.warn(
            'The "sulu_media.history" view is deprecated since 3.1 and will be removed. ' +
            'The media history tab is a "sulu_admin.list" view of the "media_versions" list.'
        );

        self.showSuccess = observable.box(false);

        self.handleShowClick = (id: string | number) => {
            const version = self.versions.find((version) => version.version === id);
            if (!version) {
                throw new Error('Version "' + id + '" was not found. This should not happen and is likely a bug.');
            }

            window.open((version.adminUrl ? version.adminUrl : version.url) + '&inline=1');
        };

        self.handleDeleteClick = action((version: string | number) => {
            self.deleteId = version;
        });

        self.handleDeleteCancel = action(() => {
            self.deleteId = undefined;
        });

        self.handleDeleteConfirm = action(() => {
            if (!self.deleteId) {
                throw new Error('The "deleteId" is not set. This should not happen and is likely a bug.');
            }

            const {resourceStore} = self.props;
            const {id, locale} = resourceStore;

            self.deleting = true;
            ResourceRequester.delete('media_versions', {id, locale, version: self.deleteId})
                .then(action(() => {
                    self.deleting = false;
                    self.deleteId = undefined;
                    self.showSuccess.set(true);
                    resourceStore.reload();
                }));
        });

        const {
            router,
            resourceStore,
        } = self.props;

        const locale = resourceStore.locale;

        if (!locale) {
            throw new Error('The resourceStore for the MediaHistory must have a locale');
        }

        router.bind('locale', locale);
    },
    methods: {
        deleting: false,

        get versions(): Array<Record<string, any>> {
            return Object.values(this.props.resourceStore.data.versions);
        },
    },
});

decorate(MediaHistory, {
    deleteId: observable,
    deleting: observable,
    versions: computed,
});

export default withToolbar(MediaHistory, function(this: MediaHistorySelf & {props: Props}): ToolbarConfig {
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
        showSuccess: this.showSuccess,
    };
});
