import React from 'react';
import {isArrayLike} from 'mobx';
import {extendable} from '../../compat/extendable';
import {default as NavigationComponent} from '../../components/Navigation';
import Router from '../../services/Router';
import userStore from '../../stores/userStore';
import navigationRegistry from './registries/navigationRegistry';
import type {NavigationItem} from './types';

type Props = {
    appVersion: string | null | undefined,
    onLogout: () => void,
    onNavigate: (route: string) => void,
    onPinToggle: () => void,
    onProfileClick: () => void,
    pinned: boolean,
    router: Router,
    suluVersion: string,
};

const SULU_CHANGELOG_URL = 'https://github.com/sulu/sulu/releases';

type Self = {
    handleNavigationItemClick: (value: string) => void,
    handlePinToggle: () => void,
    handleProfileEditClick: () => void,
    isItemActive: (navigationItem: NavigationItem) => boolean,
    props: Props,
    userImage: string | null | undefined,
    username: string,
};

export default extendable(function Navigation(props: Props, self: Self) {
    const {appVersion, suluVersion} = props;
    const navigationItems = navigationRegistry.getAll();

    return (
        <NavigationComponent
            appVersion={appVersion}
            onItemClick={self.handleNavigationItemClick}
            onLogoutClick={props.onLogout}
            onPinToggle={self.handlePinToggle}
            onProfileClick={self.handleProfileEditClick}
            pinned={props.pinned}
            suluVersion={suluVersion}
            suluVersionLink={SULU_CHANGELOG_URL}
            title="Sulu" // TODO: Get this dynamically from server
            userImage={self.userImage}
            username={self.username}
        >
            {navigationItems.filter((item: NavigationItem) => item.visible).map((item: NavigationItem) => (
                <NavigationComponent.Item
                    active={self.isItemActive(item)}
                    icon={item.icon}
                    key={item.id}
                    title={item.label}
                    value={item.id}
                >
                    {isArrayLike(item.items) &&
                        item.items.filter((subItem: NavigationItem) => subItem.visible).map((subItem) => (
                            <NavigationComponent.Item
                                active={self.isItemActive(subItem)}
                                key={subItem.id}
                                title={subItem.label}
                                value={subItem.id}
                            />
                        ))
                    }
                </NavigationComponent.Item>
            ))}
        </NavigationComponent>
    );
}, {
    methods: {
        get username(): string {
            if (!userStore.loggedIn || !userStore.contact) {
                return '';
            }

            return userStore.contact.fullName;
        },

        get userImage(): string | null | undefined {
            if (!userStore.loggedIn || !userStore.contact || !userStore.contact.avatar) {
                return undefined;
            }

            return userStore.contact.avatar.thumbnails['sulu-50x50'];
        },
    },
    setup(self) {
        self.handleNavigationItemClick = (value: string) => {
            const navigationItem = navigationRegistry.get(value);
            const view = navigationItem.view;

            if (!view) {
                return;
            }

            self.props.router.navigate(view);
            self.props.onNavigate(view);
        };

        self.handleProfileEditClick = () => {
            self.props.onProfileClick();
        };

        self.handlePinToggle = () => {
            self.props.onPinToggle();
        };

        self.isItemActive = (navigationItem: NavigationItem) => {
            const {router} = self.props;

            if (!router.route) {
                return false;
            }

            return (!!navigationItem.view && router.route.name === navigationItem.view) ||
                (!!navigationItem.childViews && navigationItem.childViews.includes(router.route.name));
        };
    },
});
