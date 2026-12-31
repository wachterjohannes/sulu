import React, {Fragment} from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {translate} from 'sulu-admin-bundle/utils/Translator';
import Button from 'sulu-admin-bundle/components/Button';
import Dialog from 'sulu-admin-bundle/components/Dialog';
import Loader from 'sulu-admin-bundle/components/Loader';
import Overlay from 'sulu-admin-bundle/components/Overlay';
import Table from 'sulu-admin-bundle/components/Table';
import ResourceListStore from 'sulu-admin-bundle/stores/ResourceListStore';
import resourceLocatorHistoryStyles from './resourceLocatorHistory.scss';

type Props = {
    disabled?: boolean,
    options: Record<string, any>,
    resourceKey: string,
};

type Self = {
    resourceListStore: ResourceListStore | null | undefined,
    open: boolean,
    showDeleteWarning: boolean,
    deleteId: string | null | undefined | number,
    handleButtonClick: () => void,
    handleOverlayConfirm: () => void,
    handleOverlayClose: () => void,
    handleDeleteClick: (id: string | number) => void,
    handleDeleteCancel: () => void,
    handleDeleteConfirm: () => void,
};

const ResourceLocatorHistory = extendable(function ResourceLocatorHistory({disabled}: Props, self: Self) {
    const {resourceListStore} = self;

    const historyRoutes = resourceListStore ? resourceListStore.data : [];

    return (
        <Fragment>
            <Button disabled={disabled} icon="su-process" onClick={self.handleButtonClick} skin="link">
                {translate('sulu_admin.show_history')}
            </Button>
            <Overlay
                confirmText={translate('sulu_admin.ok')}
                onClose={self.handleOverlayClose}
                onConfirm={self.handleOverlayConfirm}
                open={self.open}
                size="small"
                title={translate('sulu_admin.history')}
            >
                {!self.resourceListStore || self.resourceListStore.loading
                    ? <div className={resourceLocatorHistoryStyles.loader}>
                        <Loader />
                    </div>
                    : <div className={resourceLocatorHistoryStyles.resourceLocatorHistoryOverlay}>
                        <Table buttons={[{icon: 'su-trash-alt', onClick: self.handleDeleteClick}]}>
                            <Table.Header>
                                <Table.HeaderCell>{translate('sulu_admin.url')}</Table.HeaderCell>
                            </Table.Header>
                            <Table.Body>
                                {historyRoutes.map((historyRoute) => (
                                    <Table.Row id={historyRoute.id} key={historyRoute.id}>
                                        <Table.Cell>{historyRoute.slug}</Table.Cell>
                                    </Table.Row>
                                ))}
                            </Table.Body>
                        </Table>
                    </div>
                }
            </Overlay>
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmLoading={resourceListStore ? resourceListStore.deleting : false}
                confirmText={translate('sulu_admin.ok')}
                onCancel={self.handleDeleteCancel}
                onConfirm={self.handleDeleteConfirm}
                open={self.showDeleteWarning}
                title={translate('sulu_admin.delete')}
            >
                {translate('sulu_admin.resource_locator_history_delete_warning')}
            </Dialog>
        </Fragment>
    );
}, {
    setup(self) {
        self.handleButtonClick = action(() => {
            const {options, resourceKey} = self.props;
            self.resourceListStore = new ResourceListStore(resourceKey, {...options});
            self.open = true;
        });

        self.handleOverlayConfirm = action(() => {
            self.open = false;
        });

        self.handleOverlayClose = action(() => {
            self.open = false;
        });

        self.handleDeleteClick = action((id) => {
            self.showDeleteWarning = true;
            self.deleteId = id;
        });

        self.handleDeleteCancel = action(() => {
            self.showDeleteWarning = false;
            self.deleteId = undefined;
        });

        self.handleDeleteConfirm = action(() => {
            if (!self.deleteId) {
                throw new Error('The "deleteId" has not been set! This should not happen and is likely a bug!');
            }

            if (!self.resourceListStore) {
                throw new Error(
                    'The ResourceListStore has not been initialized yet! This should not happen and is likely a bug.'
                );
            }

            self.resourceListStore.deleteList([self.deleteId]).then(action(() => {
                self.showDeleteWarning = false;
                self.deleteId = undefined;
            }));
        });
    },
    methods: {
        open: false,
        showDeleteWarning: false,
    },
});

decorate(ResourceLocatorHistory, {
    open: observable,
    showDeleteWarning: observable,
});

export default ResourceLocatorHistory;
