import React, {Fragment} from 'react';
import {action, decorate, observable} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Button, Dialog, Loader, Table} from 'sulu-admin-bundle/components';
import {SingleListOverlay, withToolbar} from 'sulu-admin-bundle/containers';
import {AbstractViewToolbarAction, viewToolbarActionRegistry} from 'sulu-admin-bundle/views';
import {translate} from 'sulu-admin-bundle/utils';
import Hint from 'sulu-admin-bundle/components/Hint';
import SnippetAreaStore from './stores/SnippetAreaStore';
import snippetAreasStyles from './snippetAreas.scss';
import type {ViewProps} from 'sulu-admin-bundle/containers';

type Self = {
    openedAreaKey: string | null | undefined,
    snippetAreaStore: SnippetAreaStore,
    deleteAreaKey: string | null | undefined,
    toolbarActions: Array<AbstractViewToolbarAction>,
    handleSnippetClick: (areaKey: string) => void,
    handleAddClick: (areaKey: string) => void,
    handleListOverlayClose: () => void,
    handleListOverlayConfirm: (snippet: Record<string, any>) => void,
    handleDeleteClick: (areaKey: string) => void,
    handleDeleteDialogConfirm: () => void,
    handleDeleteDialogCancel: () => void,
};

const SnippetAreas = extendable(function SnippetAreas(props: ViewProps, self: Self) {
    if (self.snippetAreaStore.loading) {
        return <Loader />;
    }

    if (self.snippetAreaStore.forbidden) {
        return <Hint icon="su-lock" title={translate('sulu_admin.no_permissions')} />;
    }

    if (self.snippetAreaStore.unexpectedError) {
        return <Hint icon="su-exclamation-triangle" title={translate('sulu_admin.unexpected_error')} />;
    }

    const {
        attributes: {
            locale,
        },
    } = props.router;

    return (
        <Fragment>
            <Table skin="light">
                <Table.Header>
                    <Table.HeaderCell>{translate('sulu_snippet.snippet_area')}</Table.HeaderCell>
                    <Table.HeaderCell>{translate('sulu_snippet.snippet')}</Table.HeaderCell>
                </Table.Header>
                <Table.Body>
                    {Object.keys(self.snippetAreaStore.snippetAreas).map((areaKey) => {
                        const {snippetTitle, snippetUuid, key, title} = self.snippetAreaStore.snippetAreas[areaKey];

                        return (
                            <Table.Row key={key}>
                                <Table.Cell>
                                    {title}
                                </Table.Cell>
                                <Table.Cell>
                                    {snippetUuid
                                        ? <Fragment>
                                            <Button
                                                className={snippetAreasStyles.titleButton}
                                                onClick={self.handleSnippetClick}
                                                skin="text"
                                                value={key}
                                            >
                                                {snippetTitle}
                                            </Button>
                                            <Button
                                                className={snippetAreasStyles.deleteButton}
                                                icon="su-trash-alt"
                                                onClick={self.handleDeleteClick}
                                                skin="link"
                                                value={key}
                                            />
                                        </Fragment>
                                        : <Button
                                            className={snippetAreasStyles.addButton}
                                            icon="su-plus-circle"
                                            onClick={self.handleAddClick}
                                            skin="link"
                                            value={key}
                                        />
                                    }
                                </Table.Cell>
                            </Table.Row>
                        );
                    })}
                </Table.Body>
            </Table>
            <SingleListOverlay
                adapter="table"
                confirmLoading={self.snippetAreaStore.saving}
                key={self.openedAreaKey}
                listKey="snippets"
                locale={observable.box(locale as string)}
                onClose={self.handleListOverlayClose}
                onConfirm={self.handleListOverlayConfirm}
                open={!!self.openedAreaKey}
                options={{areas: self.openedAreaKey}}
                resourceKey="snippets"
                title={translate('sulu_snippet.selection_overlay_title')}
            />
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmLoading={self.snippetAreaStore.deleting}
                confirmText={translate('sulu_admin.ok')}
                onCancel={self.handleDeleteDialogCancel}
                onConfirm={self.handleDeleteDialogConfirm}
                open={!!self.deleteAreaKey}
                title={translate('sulu_admin.delete_warning_title')}
            >
                {translate('sulu_admin.delete_warning_text')}
            </Dialog>
            {self.toolbarActions.map((toolbarAction) => toolbarAction.getNode())}
        </Fragment>
    );
}, {
    setup(self) {
        self.handleSnippetClick = action((areaKey) => {
            const {router, route} = self.props;
            const {snippetEditViews = {}} = route.options;
            const {snippetUuid, templateKey} = self.snippetAreaStore.snippetAreas[areaKey];

            if (!templateKey) {
                return;
            }

            router.navigate(snippetEditViews[templateKey], {id: snippetUuid});
        });

        self.handleAddClick = action((areaKey) => {
            self.openedAreaKey = areaKey;
        });

        self.handleListOverlayClose = action(() => {
            self.openedAreaKey = undefined;
        });

        self.handleListOverlayConfirm = action((snippet) => {
            if (!self.openedAreaKey) {
                throw new Error(
                    'The snippet area for saving has not been defined! This should not happen and is likely a bug.'
                );
            }

            self.snippetAreaStore.save(self.openedAreaKey, snippet.id).then(action(() => {
                self.openedAreaKey = undefined;
            }));
        });

        self.handleDeleteClick = action((areaKey) => {
            self.deleteAreaKey = areaKey;
        });

        self.handleDeleteDialogConfirm = () => {
            if (!self.deleteAreaKey) {
                throw new Error('The area to delete has not been set! This should not happen and is likely a bug.');
            }

            self.snippetAreaStore.delete(self.deleteAreaKey).then(action(() => {
                self.deleteAreaKey = undefined;
            }));
        };

        self.handleDeleteDialogCancel = action(() => {
            self.deleteAreaKey = undefined;
        });

        const {router} = self.props;
        const {
            attributes: {
                webspace,
            },
        } = router;

        if (typeof webspace !== 'string') {
            throw new Error('The "webspace" router attribute must be a string!');
        }

        self.snippetAreaStore = new SnippetAreaStore(webspace);

        self.toolbarActions = [];
        const {toolbarActions = []} = router.route.options;
        toolbarActions.forEach((toolbarAction) => {
            self.toolbarActions.push(new (viewToolbarActionRegistry.get(toolbarAction.type))(
                router,
                toolbarAction.options
            ));
        });
    },
    methods: {
        openedAreaKey: undefined,
        deleteAreaKey: undefined,

        componentWillUnmount() {
            this.toolbarActions.forEach((toolbarAction) => toolbarAction.destroy());
        },
    },
});

decorate(SnippetAreas, {
    openedAreaKey: observable,
    deleteAreaKey: observable,
});

export default withToolbar(SnippetAreas, function(this: Self & {props: ViewProps}) {
    return {
        items: this.toolbarActions
            .map((toolbarAction) => toolbarAction.getToolbarItemConfig())
            .filter((item) => item != null),
    };
});
