import React from 'react';
import {action, decorate, observable} from 'mobx';
import classNames from 'classnames';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import Item from './Item';
import navigationStyles from './navigation.scss';
import UserSection from './UserSection';
import type {ComponentProps, ReactElement, ReactNode} from 'react';

type Props = {
    appVersion: string | null | undefined,
    appVersionLink?: string,
    children: ReactNode,
    onItemClick: (id: string) => void,
    onLogoutClick: () => void,
    onPinToggle?: () => void,
    onProfileClick: () => void,
    pinned?: boolean,
    suluVersion: string,
    suluVersionLink: string,
    title: string,
    userImage: string | null | undefined,
    username: string,
};

type ItemElement = ReactElement<ComponentProps<typeof Item>>;

const getSubItems = (item: ItemElement) => React.Children.toArray(item.props.children) as Array<ItemElement>;

interface NavigationSelf {
    cloneChildren: () => ReactNode,
    expandedChild: any,
    findDefaultExpandedChild: (children: ReactNode) => void,
    handleItemClick: (value?: any) => void,
    handlePinToggle: () => void,
    setExpandedChild: (value?: any) => void,
}

const Navigation = extendable(function Navigation(
    {onLogoutClick, onPinToggle, onProfileClick, pinned, suluVersion, userImage, username}: Props,
    self: NavigationSelf
) {
    const pinClass = classNames(navigationStyles.pin, {[navigationStyles.active]: pinned});

    return (
        <div className={navigationStyles.navigation}>
            <div className={navigationStyles.header}>
                <span className={navigationStyles.logo} title={suluVersion}>
                    <Icon name="su-sulu-logo" />
                </span>

                {onPinToggle &&
                    <button className={pinClass} onClick={self.handlePinToggle} type="button">
                        <Icon className={navigationStyles.pinIcon} name="su-stick-right" />
                    </button>
                }
            </div>

            <div className={navigationStyles.items}>
                {self.cloneChildren()}
            </div>

            <div className={navigationStyles.footer}>
                <UserSection
                    onLogoutClick={onLogoutClick}
                    onProfileClick={onProfileClick}
                    userImage={userImage}
                    username={username}
                />
            </div>
        </div>
    );
}, {
    defaultProps: {
        appVersion: undefined,
        pinned: false,
        userImage: undefined,
    },
    setup(self) {
        self.findDefaultExpandedChild = (children) => {
            const activeItems = (React.Children.toArray(children) as Array<ItemElement>)
                .filter((item) => getSubItems(item).some((subItem) => subItem.props.active));

            self.setExpandedChild(activeItems.length ? activeItems[activeItems.length - 1].props.value : null);
        };

        self.handleItemClick = (value) => {
            if (self.expandedChild === value) {
                self.setExpandedChild(null);

                return;
            }

            self.setExpandedChild(value);
            self.props.onItemClick(value);
        };

        self.handlePinToggle = () => self.props.onPinToggle?.();

        self.findDefaultExpandedChild(self.props.children);
    },
    methods: {
        expandedChild: null,

        setExpandedChild(value?: any) {
            this.expandedChild = value;
        },

        componentDidUpdate(prevProps: Props) {
            if (prevProps.children !== this.props.children) {
                this.findDefaultExpandedChild(this.props.children);
            }
        },

        cloneChildren() {
            const {expandedChild, handleItemClick} = this;

            return React.Children.map(this.props.children as Array<ItemElement>, (child) => {
                return React.cloneElement(child, {
                    children: child.props.children
                        ? React.Children.map(child.props.children as Array<ItemElement | null>, (subChild) => (
                            subChild && React.cloneElement(subChild, {onClick: handleItemClick})
                        ))
                        : undefined,
                    expanded: child.props.value === expandedChild
                        || getSubItems(child).some((subChild) => subChild.props.value === expandedChild),
                    onClick: handleItemClick,
                });
            });
        },
    },
    statics: {Item},
});

decorate(Navigation, {
    expandedChild: observable,
    setExpandedChild: action,
});

export default Navigation;
