import React from 'react';
import {action, decorate, observable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import Button from '../Button';
import {translate} from '../../utils';
import userSectionStyles from './userSection.scss';

type Props = {
    onLogoutClick: () => void,
    onProfileClick: () => void,
    userImage: string | null | undefined,
    username: string,
};

interface UserSectionSelf {
    close: () => void,
    handleButtonClick: () => void,
    handleLogoutClick: () => void,
    handleProfileClick: () => void,
    open: boolean,
}

const UserSection = extendable(function UserSection({userImage, username}: Props, self: UserSectionSelf) {
    const {open} = self;

    const menuClass = classNames(userSectionStyles.menu, open && userSectionStyles.open);
    const buttonClass = classNames(userSectionStyles.button, open && userSectionStyles.active);

    return (
        <div className={userSectionStyles.userSection}>
            <button
                className={buttonClass}
                onClick={self.handleButtonClick}
                type="button"
            >
                <div className={userSectionStyles.userImage}>
                    {userImage && (
                        <img
                            alt={username}
                            className={userSectionStyles.image}
                            src={userImage}
                            title={username}
                        />)
                    }

                    {!userImage && <Icon className={userSectionStyles.placeholder} name="su-user" />}
                </div>

                <span className={userSectionStyles.username}>
                    {username}
                </span>

                <Icon name={open ? 'su-angle-down' : 'su-angle-up'} />
            </button>

            <div className={menuClass} hidden={!open}>
                <Button
                    className={userSectionStyles.menuButton}
                    icon="su-user"
                    onClick={self.handleProfileClick}
                    size="large"
                    skin="text"
                >
                    {translate('sulu_admin.edit_profile')}
                </Button>

                <Button
                    className={userSectionStyles.menuButton}
                    icon="su-sign-out-alt"
                    onClick={self.handleLogoutClick}
                    size="large"
                    skin="text"
                >
                    {translate('sulu_admin.logout')}
                </Button>
            </div>
        </div>
    );
}, {
    setup(self) {
        self.handleButtonClick = action(() => {
            self.open = !self.open;
        });

        self.close = action(() => {
            self.open = false;
        });

        self.handleProfileClick = () => {
            self.close();
            self.props.onProfileClick();
        };

        self.handleLogoutClick = () => {
            self.close();
            self.props.onLogoutClick();
        };
    },
    methods: {
        open: false,
    },
});

decorate(UserSection, {
    open: observable,
});

export default UserSection;
