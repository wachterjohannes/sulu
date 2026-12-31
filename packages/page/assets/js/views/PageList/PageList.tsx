import {action, decorate, intercept, observable} from 'mobx';
import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Loader, Icon} from 'sulu-admin-bundle/components';
import {formMetadataStore, List, ListStore, withToolbar} from 'sulu-admin-bundle/containers';
import {AbstractViewToolbarAction, viewToolbarActionRegistry} from 'sulu-admin-bundle/views';
import userStore from 'sulu-admin-bundle/stores/userStore/userStore';
import {translate} from 'sulu-admin-bundle/utils';
import {Route} from 'sulu-admin-bundle/services';
import pageListStyles from './pageList.scss';
import type {Localization} from 'sulu-admin-bundle/stores';
import type {ViewProps} from 'sulu-admin-bundle/containers';
import type {AttributeMap} from 'sulu-admin-bundle/services';
import type {Webspace} from '../../stores/webspaceStore/types';
import type {IObservableValue} from 'mobx';
import type {ReactNode} from 'react';
import type {ObservableOptions} from 'sulu-admin-bundle/containers/List/types';

const USER_SETTINGS_KEY = 'page_list';
const PAGES_RESOURCE_KEY = 'pages';

function getUserSettingsKeyForWebspace(webspace: string) {
    return [USER_SETTINGS_KEY, webspace].join('_');
}

type Props = Omit<ViewProps, 'webspace' | 'webspaceKey'> & {
    webspace: Webspace,
    webspaceKey: IObservableValue<string>,
};

type Self = {
    page: IObservableValue<number | undefined>,
    locale: IObservableValue<string>,
    excludeGhostsAndShadows: IObservableValue<boolean>,
    toolbarActions: Array<AbstractViewToolbarAction>,
    listStore: ListStore,
    excludeGhostsAndShadowsDisposer: () => void,
    webspaceKeyDisposer: () => void,
    availablePageTypes: Array<string>,
    availablePageTypesLoading: boolean,
    errors: Array<string>,
    redirectToWebspaceLocale: () => void,
    findDefaultLocale: (localizations: Array<Localization>) => string | null | undefined,
    handleEditClick: (id: string | number) => void,
    handleItemAdd: (id?: string | null | undefined | number) => void,
    handleCopyFinished: (response: Record<string, any>) => void,
    getIndicators: (item: Record<string, any>) => Array<ReactNode>,
    handleCopyError: (error?: Record<string, any>) => void,
    handleDeleteError: (error?: Record<string, any>) => void,
};

const PageList = extendable(function PageList({webspace}: Props, self: Self) {
    return (
        <div className={pageListStyles.pageList}>
            {self.availablePageTypesLoading
                ? <Loader />
                : <List
                    adapterOptions={{
                        column_list: {
                            display_root_level_toolbar: false,
                            get_indicators: self.getIndicators,
                        },
                    }}
                    adapters={['column_list', 'tree_table']}
                    copyable={!!(webspace && webspace._permissions.add)}
                    onCopyError={self.handleCopyError}
                    onCopyFinished={self.handleCopyFinished}
                    onDeleteError={self.handleDeleteError}
                    onItemAdd={webspace && webspace._permissions.add ? self.handleItemAdd : undefined}
                    onItemClick={self.handleEditClick}
                    searchable={false}
                    selectable={false}
                    store={self.listStore}
                    toolbarClassName={pageListStyles.listToolbar}
                />
            }
            {self.toolbarActions.map((toolbarAction) => toolbarAction.getNode())}
        </div>
    );
}, {
    statics: {
        getDerivedRouteAttributes(route: Route, attributes: AttributeMap) {
            if (typeof attributes.webspace !== 'string') {
                throw new Error('The "webspace" router attribute must be a string!');
            }

            return {
                active: ListStore.getActiveSetting(
                    PAGES_RESOURCE_KEY,
                    getUserSettingsKeyForWebspace(attributes.webspace)
                ),
            };
        },
    },
    setup(self) {
        self.excludeGhostsAndShadows = observable.box(false);

        self.locale = observable.box() as IObservableValue<string>;

        self.page = observable.box();

        self.redirectToWebspaceLocale = action(() => {
            const {webspace, router} = self.props;

            if (!webspace || !webspace.localizations) {
                return;
            }

            if (webspace.allLocalizations.find((localization) => localization.localization === self.locale.get())) {
                return;
            }

            const locale = webspace.allLocalizations.find(
                (localization) => localization.localization === userStore.contentLocale
            ) ? userStore.contentLocale : self.findDefaultLocale(webspace.localizations);

            if (!locale) {
                throw new Error(
                    'Default locale in webspace "' + webspace.key + '" not found'
                );
            }

            if (locale === self.locale.get()) {
                return;
            }

            router.redirect(router.route.name, {...router.attributes, locale});
        });

        self.findDefaultLocale = (localizations) => {
            for (const localization of localizations) {
                if (localization.default) {
                    return localization.locale;
                }

                if (localization.children) {
                    const locale = self.findDefaultLocale(localization.children);

                    if (locale) {
                        return locale;
                    }
                }
            }
        };

        self.handleEditClick = (id) => {
            const {router} = self.props;
            router.navigate(
                'sulu_page.page_edit_form',
                {
                    id,
                    locale: self.locale.get(),
                    webspace: router.attributes.webspace,
                }
            );
        };

        self.handleItemAdd = (id) => {
            const {router} = self.props;
            router.navigate(
                'sulu_page.page_add_form',
                {
                    parentId: id,
                    locale: self.locale.get(),
                    webspace: router.attributes.webspace,
                }
            );
        };

        self.handleCopyFinished = (response) => {
            const {webspaceKey} = self.props;
            if (webspaceKey.get() !== response.webspace) {
                webspaceKey.set(response.webspace);
            }
        };

        self.getIndicators = (item) => {
            const indicators: Array<ReactNode> = [];

            if (!self.availablePageTypes.includes(item.template)) {
                indicators.push(<Icon key="missing-template" name="su-exclamation-circle" />);
            }

            return indicators;
        };

        self.handleCopyError = action((error) => {
            const message = error?.detail || error?.title || translate('sulu_admin.unexpected_copy_server_error');

            self.errors.push(message);
        });

        self.handleDeleteError = action((error) => {
            const message = error?.detail || error?.title || translate('sulu_admin.unexpected_delete_server_error');

            self.errors.push(message);
        });

        const {router, webspaceKey} = self.props;

        const {
            attributes: {
                webspace,
            },
        } = router;

        if (typeof webspace !== 'string') {
            throw new Error('The "webspace" router attribute must be a string!');
        }

        const observableOptions: ObservableOptions = {page: self.page};
        const requestParameters = {webspace};

        self.redirectToWebspaceLocale();
        router.bind('locale', self.locale);

        router.bind('page', self.page, 1);

        router.bind('excludeGhostsAndShadows', self.excludeGhostsAndShadows, false);
        observableOptions['exclude-ghosts'] = self.excludeGhostsAndShadows;
        observableOptions['exclude-shadows'] = self.excludeGhostsAndShadows;

        observableOptions.locale = self.locale;

        self.toolbarActions = [];
        const {toolbarActions = []} = router.route.options;
        toolbarActions.forEach((toolbarAction) => {
            self.toolbarActions.push(new (viewToolbarActionRegistry.get(toolbarAction.type))(
                router,
                toolbarAction.options
            ));
        });

        self.listStore = new ListStore(
            PAGES_RESOURCE_KEY,
            PAGES_RESOURCE_KEY,
            getUserSettingsKeyForWebspace(webspace),
            observableOptions,
            requestParameters
        );
        router.bind('active', self.listStore.active);

        formMetadataStore.getSchemaTypes('page', {webspace, onlyKeys: true})
            .then(action((schemaTypes) => {
                self.availablePageTypes = Object.keys(schemaTypes!.types);
                self.availablePageTypesLoading = false;
            }));

        self.excludeGhostsAndShadowsDisposer = intercept(self.excludeGhostsAndShadows, (change) => {
            self.listStore.clear();
            return change;
        });

        self.webspaceKeyDisposer = intercept(webspaceKey, (change) => {
            self.listStore.destroy();
            self.listStore.active.set(undefined);
            return change;
        });
    },
    methods: {
        availablePageTypes: [],
        availablePageTypesLoading: true,
        errors: [],

        componentWillUnmount() {
            this.webspaceKeyDisposer();
            this.listStore.destroy();
            this.excludeGhostsAndShadowsDisposer();
            this.toolbarActions.forEach((toolbarAction) => toolbarAction.destroy());
        },
    },
});

decorate(PageList, {
    availablePageTypes: observable,
    availablePageTypesLoading: observable,
    errors: observable,
});

const PageListWithToolbar = withToolbar(PageList, function(this: Self & {props: Props}) {
    const {webspace} = this.props;

    if (!webspace) {
        return {};
    }

    return {
        errors: this.errors,
        items: [
            {
                label: translate('sulu_page.show_ghost_and_shadow'),
                onClick: action(() => {
                    this.excludeGhostsAndShadows.set(!this.excludeGhostsAndShadows.get());
                }),
                type: 'toggler',
                value: !this.excludeGhostsAndShadows.get(),
            },
            ...this.toolbarActions
                .map((toolbarAction) => toolbarAction.getToolbarItemConfig())
                .filter((item) => item != null),
        ],
        locale: {
            value: this.locale.get(),
            onChange: action((locale) => {
                this.locale.set(locale);
            }),
            options: webspace.allLocalizations.map((localization) => ({
                value: localization.localization,
                label: localization.name,
            })),
        },
    };
});

export default PageListWithToolbar;
