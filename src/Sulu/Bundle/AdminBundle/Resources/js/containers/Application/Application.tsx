import {action, autorun, extendObservable} from 'mobx';
import classNames from 'classnames';
import React, {Fragment} from 'react';
import log from 'loglevel';
import {extendable} from '../../compat/extendable';
import Navigation from '../Navigation';
import Backdrop from '../../components/Backdrop';
import Loader from '../../components/Loader';
import initializer from '../../services/initializer';
import Router from '../../services/Router';
import userStore from '../../stores/userStore';
import Login from '../Login';
import ProfileFormOverlay from '../ProfileFormOverlay';
import Sidebar, {sidebarStore} from '../Sidebar';
import Toolbar from '../Toolbar';
import ViewRenderer, {viewRegistry} from '../ViewRenderer';
import './global.scss';
import SnackbarContainer from '../../components/SnackbarContainer';
import snackbarStore from '../../stores/snackbarStore';
import Snackbar from '../../components/Snackbar';
import blockingOverlayRegistry from './registries/blockingOverlayRegistry';
import applicationStyles from './application.scss';

const NAVIGATION_PINNED_SETTING_KEY = 'sulu_admin.application.navigation_pinned';

type Props = {
    appVersion: string | null | undefined,
    router: Router,
    suluVersion: string,
};

type NavigationState = 'pinned' | 'hidden' | 'visible';

type Self = {
    closeProfileFormOverlay: () => void,
    handleLoginSuccess: () => void,
    handleLogout: () => void,
    handleNavigate: () => void,
    handleNavigationButtonClick: () => void,
    handlePinToggle: () => void,
    handleProfileEditClick: () => void,
    handleProfileOverlayClose: () => void,
    navigationPinned: boolean,
    navigationPinnedDisposer: () => void,
    navigationState: NavigationState,
    navigationVisible: boolean,
    openedProfileFormOverlay: boolean,
    openProfileFormOverlay: () => void,
    props: Props,
    setNavigationState: (state: NavigationState) => void,
    toggleNavigation: () => void,
    toggleNavigationPinned: () => void,
};

export default extendable(function Application(props: Props, self: Self) {
    const {appVersion, router, suluVersion} = props;
    const {loggedIn} = userStore;

    const fullscreenView = !!router.route && viewRegistry.getConfig(router.route.type).fullscreen === true;

    const rootClass = classNames(
        applicationStyles.root,
        {
            [applicationStyles.visible]: loggedIn,
            [applicationStyles.navigationVisible]: self.navigationVisible,
            [applicationStyles.navigationPinned]: self.navigationPinned,
        }
    );

    const sidebarClass = classNames(
        applicationStyles.sidebar,
        sidebarStore.size && applicationStyles[sidebarStore.size]
    );

    const snackbarClass = classNames(
        applicationStyles.snackbar,
        sidebarStore.size && applicationStyles[sidebarStore.size],
        {
            [applicationStyles.isNavigationVisible]: self.navigationVisible,
            [applicationStyles.isNavigationPinned]: self.navigationPinned,
        }
    );

    const contentClass = classNames(
        applicationStyles.content,
        {
            [applicationStyles.withSidebar]: sidebarStore.view,
            [applicationStyles.withPinnedNavigation]: self.navigationPinned,
        }
    );

    return (
        <Fragment>
            {!loggedIn &&
                <Login
                    backLink="/" // TODO: Get the correct link here from the backend
                    initialized={!initializer.loading && !!initializer.initializedTranslationsLocale}
                    onLoginSuccess={self.handleLoginSuccess}
                    router={router}
                />
            }
            {fullscreenView && initializer.initialized && initializer.initializedTranslationsLocale &&
                <div className={applicationStyles.fullscreen}>
                    {router.route &&
                        <ViewRenderer router={router} />
                    }
                </div>
            }
            {!fullscreenView && (initializer.initialized && initializer.initializedTranslationsLocale
                ? <Fragment>
                    <div className={rootClass}>
                        <nav className={applicationStyles.navigation}>
                            <Navigation
                                appVersion={appVersion}
                                onLogout={self.handleLogout}
                                onNavigate={self.handleNavigate}
                                onPinToggle={self.handlePinToggle}
                                onProfileClick={self.handleProfileEditClick}
                                pinned={self.navigationPinned}
                                router={router}
                                suluVersion={suluVersion}
                            />
                        </nav>
                        <div className={contentClass}>
                            <main className={applicationStyles.main}>
                                <div className={applicationStyles.viewContainer}>
                                    {router.route && !blockingOverlayRegistry.isAnyBlocking() &&
                                        <ViewRenderer router={router} />
                                    }
                                </div>
                                <header>
                                    <Toolbar
                                        navigationOpen={self.navigationVisible}
                                        onNavigationButtonClick={
                                            self.navigationPinned
                                                ? undefined
                                                : self.handleNavigationButtonClick
                                        }
                                    />
                                </header>
                            </main>
                            <Sidebar className={sidebarClass} />
                            {self.navigationVisible && !self.navigationPinned &&
                                <Backdrop
                                    fixed={false}
                                    onClick={self.handleNavigationButtonClick}
                                    visible={false}
                                />
                            }
                        </div>
                    </div>
                    <ProfileFormOverlay
                        onClose={self.handleProfileOverlayClose}
                        open={self.openedProfileFormOverlay}
                    />
                    {blockingOverlayRegistry.getAll().map(({name, overlay: BlockingOverlay}) => (
                        <BlockingOverlay key={name} />
                    ))}
                    {
                        snackbarStore.messages.length
                            ? <SnackbarContainer className={snackbarClass}>
                                {snackbarStore.messages.map((message, index) => {
                                    return (
                                        <Snackbar
                                            icon={message.icon}
                                            key={index}
                                            message={message.text}
                                            skin="floating"
                                            type={message.type}
                                        />
                                    );
                                })}
                            </SnackbarContainer>
                            : null
                    }
                </Fragment>
                : <div className={applicationStyles.loader}>
                    <Loader />
                </div>
            )}
        </Fragment>
    );
}, {
    methods: {
        openProfileFormOverlay: action(function(this: Self) {
            this.openedProfileFormOverlay = true;
        }),

        closeProfileFormOverlay: action(function(this: Self) {
            this.openedProfileFormOverlay = false;
        }),

        get navigationPinned(): boolean {
            return this.navigationState === 'pinned';
        },

        set navigationPinned(value: boolean) {
            this.setNavigationState(value ? 'pinned' : 'hidden');
        },

        get navigationVisible(): boolean {
            return this.navigationPinned || this.navigationState === 'visible';
        },

        set navigationVisible(value: boolean) {
            if (this.navigationPinned) {
                log.warn('Changing the visibility of the navigation is not allowed while navigation is pinned!');
                return;
            }

            this.setNavigationState(value ? 'visible' : 'hidden');
        },

        setNavigationState: action(function(this: Self, state: NavigationState) {
            this.navigationState = state;
        }),

        componentWillUnmount() {
            this.navigationPinnedDisposer();
        },

        toggleNavigation() {
            this.navigationVisible = !this.navigationVisible;
        },

        toggleNavigationPinned() {
            this.navigationPinned = !this.navigationPinned;
            userStore.setPersistentSetting(NAVIGATION_PINNED_SETTING_KEY, this.navigationPinned);
        },
    },
    setup(self) {
        extendObservable(self, {
            openedProfileFormOverlay: false,
            navigationState: undefined,
        });

        self.handleNavigationButtonClick = () => {
            self.toggleNavigation();
        };

        self.handlePinToggle = () => {
            self.toggleNavigationPinned();
        };

        self.handleNavigate = () => {
            if (!self.navigationPinned) {
                self.toggleNavigation();
            }
        };

        self.handleLoginSuccess = () => {
            self.props.router.reload();
        };

        self.handleLogout = () => {
            userStore.logout().then(() => {
                if (self.navigationVisible && !self.navigationPinned) {
                    self.toggleNavigation();
                }
            });
        };

        self.handleProfileOverlayClose = () => {
            self.closeProfileFormOverlay();
        };

        self.handleProfileEditClick = () => {
            self.openProfileFormOverlay();
        };

        self.navigationPinnedDisposer = autorun(
            () => self.navigationPinned = !!userStore.getPersistentSetting(NAVIGATION_PINNED_SETTING_KEY)
        );
    },
});
