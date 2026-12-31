import React, {Fragment} from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Dialog} from 'sulu-admin-bundle/components';
import {List, ListStore} from 'sulu-admin-bundle/containers';
import {ResourceRequester} from 'sulu-admin-bundle/services';
import {translate} from 'sulu-admin-bundle/utils';
import log from 'loglevel';
import type {ItemActionConfig} from 'sulu-admin-bundle/containers/List/types';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';
import type {IObservableValue} from 'mobx';

type Props = FieldTypeProps<void>;

type Self = {
    listStore: ListStore,
    page: IObservableValue<number>,
    restoreId: string | null | undefined | number,
    restoring: boolean,
    get resourceKey(): string,
    get listKey(): string,
    get userSettingsKey(): string,
    get parentRoute(): string,
    handleRestoreClick: (id: string | number) => void,
    handleCancel: () => void,
    handleConfirm: () => void,
    getListItemActions: () => Array<ItemActionConfig>,
};

const SettingsVersions = extendable(function SettingsVersions(props: Props, self: Self) {
    return (
        <Fragment>
            <List
                adapters={['table']}
                filterable={false}
                itemActionsProvider={self.getListItemActions}
                searchable={false}
                selectable={false}
                showColumnOptions={false}
                store={self.listStore}
            />
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmLoading={self.restoring}
                confirmText={translate('sulu_admin.ok')}
                onCancel={self.handleCancel}
                onConfirm={self.handleConfirm}
                open={!!self.restoreId}
                title={translate('sulu_page.restore_version')}
            >
                {translate('sulu_page.restore_version_text')}
            </Dialog>
        </Fragment>
    );
}, {
    setup(self) {
        self.handleRestoreClick = action((id) => {
            self.restoreId = id;
        });

        self.handleCancel = action(() => {
            self.restoreId = undefined;
        });

        self.handleConfirm = action(() => {
            const {
                formInspector: {
                    id,
                    locale,
                    options: {
                        webspace,
                    },
                },
                router,
            } = self.props;

            self.restoring = true;
            ResourceRequester
                .post(self.resourceKey, {}, {action: 'restore', id, version: self.restoreId, locale, webspace})
                .then(action(() => {
                    self.restoring = false;
                    self.restoreId = undefined;
                    if (!router) {
                        throw new Error('A router is required for this field type to work properly!');
                    }
                    router.navigate(self.parentRoute, {id, locale, webspace});
                }));
        });

        self.getListItemActions = () => {
            return [
                {
                    icon: 'su-process',
                    onClick: self.handleRestoreClick,
                },
            ];
        };

        // @deprecated
        log.warn(
            'The "SettingsVersions" field-type is deprecated since 2.3 and will be removed. ' +
            'Use a list view with the the "RestoreVersionItemAction" to restore previous versions instead.'
        );

        const {formInspector} = self.props;

        self.listStore = new ListStore(
            self.resourceKey,
            self.listKey,
            self.userSettingsKey,
            {locale: formInspector.locale, page: self.page},
            {id: formInspector.id, webspace: formInspector.options.webspace}
        );

        formInspector.addSaveHandler((action) => {
            if (action !== 'publish') {
                return;
            }

            self.listStore.reload();
        });
    },
    methods: {
        page: observable.box(1),
        restoreId: undefined,
        restoring: false,

        get resourceKey(): string {
            const {
                schemaOptions: {
                    resource_key: {
                        value: resourceKey,
                    } = {},
                },
            } = this.props;

            if (resourceKey === undefined || typeof resourceKey !== 'string') {
                throw new Error(
                    'The "resource_key" schemaOption is mandatory and must be a string, but received ' +
                    typeof resourceKey + '!'
                );
            }

            return resourceKey;
        },

        get listKey(): string {
            const {
                schemaOptions: {
                    list_key: {
                        value: listKey = this.resourceKey,
                    } = {},
                },
            } = this.props;

            if (typeof listKey !== 'string') {
                throw new Error(
                    'The "list_key" schemaOption must be a string, but received ' +
                    typeof listKey + '!'
                );
            }

            return listKey;
        },

        get userSettingsKey(): string {
            const {
                schemaOptions: {
                    user_settings_key: {
                        value: userSettingsKey = this.listKey,
                    } = {},
                },
            } = this.props;

            if (typeof userSettingsKey !== 'string') {
                throw new Error(
                    'The "user_settings_key" schemaOption must be a string, but received ' +
                    typeof userSettingsKey + '!'
                );
            }

            return userSettingsKey;
        },

        get parentRoute(): string {
            const {router} = this.props;

            if (!router?.route?.parent?.name) {
                throw new Error(
                    'A route with a valid parent route is required for this field type to work properly!'
                );
            }

            return router.route.parent.name;
        },
    },
});

decorate(SettingsVersions, {
    page: observable,
    restoreId: observable,
    restoring: observable,
});

export default SettingsVersions;
