import React, {Fragment} from 'react';
import {action, decorate, observable, toJS} from 'mobx';
import equals from 'fast-deep-equal';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {MultiItemSelection} from 'sulu-admin-bundle/components';
import {MultiListOverlay} from 'sulu-admin-bundle/containers';
import {translate} from 'sulu-admin-bundle/utils';
import ContactAccountSelectionStore from './stores/ContactAccountSelectionStore';
import contactAccountSelectionStyles from './contactAccountSelection.scss';

type Props = {
    disabled: boolean,
    onChange: (value: Array<string>) => void,
    onItemClick?: (itemId: string, item?: Record<string, any> | null | undefined) => void,
    value: Array<string>,
};

type Self = {
    openedOverlayType: string | null | undefined,
    store: ContactAccountSelectionStore,
    get loadedIds(): Array<string>,
    handleAddButtonClick: (type?: string | null | undefined) => void,
    handleOverlayClose: () => void,
    handleConfirm(items: Array<Record<string, any>>, prefix: string): void,
    handleContactConfirm: (contacts: Array<Record<string, any>>) => void,
    handleAccountConfirm: (accounts: Array<Record<string, any>>) => void,
    callChange(): void,
    handleRemove: (id: string) => void,
    handleSorted: (oldItemIndex: number, newItemIndex: number) => void,
    handleItemClick: (itemId: string, item?: Record<string, any> | null | undefined) => void,
};

const ContactAccountSelection = extendable(function ContactAccountSelection({disabled, value}: Props, self: Self) {
    return (
        <Fragment>
            <MultiItemSelection
                disabled={disabled || false}
                label={translate('sulu_contact.contact_account_selection_label', {count: value ? value.length : 0})}
                leftButton={{
                    icon: 'su-plus-circle',
                    onClick: self.handleAddButtonClick,
                    options: [
                        {label: translate('sulu_contact.people'), value: 'contacts'},
                        {label: translate('sulu_contact.organizations'), value: 'accounts'},
                    ],
                }}
                loading={self.store.loading}
                onItemClick={self.handleItemClick}
                onItemsSorted={self.handleSorted}
            >
                {self.store.items.map((item, index) => (
                    <MultiItemSelection.Item
                        id={item.id}
                        index={index + 1}
                        key={item.id}
                        onRemove={self.handleRemove}
                        value={item}
                    >
                        <div className={contactAccountSelectionStyles.item}>
                            {item.fullName || item.name}
                        </div>
                    </MultiItemSelection.Item>
                ))}
            </MultiItemSelection>
            <MultiListOverlay
                adapter="table"
                listKey="contacts"
                onClose={self.handleOverlayClose}
                onConfirm={self.handleContactConfirm}
                open={self.openedOverlayType === 'contacts'}
                preloadSelectedItems={false}
                preSelectedItems={self.store.contactItems}
                resourceKey="contacts"
                title={translate('sulu_contact.contact_selection_overlay_title')}
            />
            <MultiListOverlay
                adapter="table"
                listKey="accounts"
                onClose={self.handleOverlayClose}
                onConfirm={self.handleAccountConfirm}
                open={self.openedOverlayType === 'accounts'}
                preloadSelectedItems={false}
                preSelectedItems={self.store.accountItems}
                resourceKey="accounts"
                title={translate('sulu_contact.account_selection_overlay_title')}
            />
        </Fragment>
    );
}, {
    defaultProps: {
        disabled: false,
        value: [],
    },
    setup(self) {
        self.handleAddButtonClick = action((type) => {
            self.openedOverlayType = type;
        });

        self.handleOverlayClose = action(() => {
            self.openedOverlayType = undefined;
        });

        self.handleContactConfirm = action((contacts) => {
            self.handleConfirm(contacts, ContactAccountSelectionStore.contactPrefix);
        });

        self.handleAccountConfirm = action((accounts) => {
            self.handleConfirm(accounts, ContactAccountSelectionStore.accountPrefix);
        });

        self.handleRemove = (id) => {
            self.store.remove(id);
            self.callChange();
        };

        self.handleSorted = (oldItemIndex, newItemIndex) => {
            self.store.move(oldItemIndex, newItemIndex);
            self.callChange();
        };

        self.handleItemClick = (itemId, item) => {
            const {onItemClick} = self.props;

            if (!onItemClick) {
                return;
            }

            onItemClick(itemId, item);
        };

        const {value} = self.props;

        self.store = new ContactAccountSelectionStore();
        self.store.loadItems(value);
    },
    methods: {
        openedOverlayType: undefined,

        componentDidUpdate(prevProps: Props) {
            const {value} = this.props;

            if (!equals(toJS(prevProps.value), toJS(value)) && !this.store.loading) {
                this.store.loadItems(value);
            }
        },

        get loadedIds(): Array<string> {
            return toJS(this.store.items.map((item) => item.id));
        },

        handleConfirm: action(function(this: Self & {props: Props}, items: Array<Record<string, any>>, prefix: string) {
            const {onChange, value} = this.props;

            const itemIds = items.map((item) => prefix + item.id);

            onChange([
                ...value.filter((id) => !id.startsWith(prefix) || itemIds.includes(id)),
                ...itemIds.filter((id) => !value.includes(id)),
            ]);

            this.openedOverlayType = undefined;
        }),

        callChange() {
            const {onChange} = this.props;

            onChange(this.loadedIds);
        },
    },
});

decorate(ContactAccountSelection, {
    openedOverlayType: observable,
});

export default ContactAccountSelection;
