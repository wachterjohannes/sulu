import React from 'react';
import {action, autorun, computed, decorate, toJS} from 'mobx';
import classNames from 'classnames';
import equals from 'fast-deep-equal';
import {extendable} from '../../compat/extendable';
import Dialog from '../../components/Dialog';
import Overlay from '../../components/Overlay';
import List from '../../containers/List';
import ListStore from '../../containers/List/stores/ListStore';
import {translate} from '../../utils';
import listOverlayStyles from './listOverlay.scss';
import type {OverlayType} from './types';

type Props = {
    adapter: string,
    allowActivateForDisabledItems: boolean,
    clearSelectionOnClose: boolean,
    confirmLoading?: boolean,
    disabledIds: Array<string | number>,
    itemDisabledCondition?: string | null | undefined,
    itemDisabledConditionData?: Record<string, unknown>,
    listStore: ListStore,
    onClose: () => void,
    onConfirm: () => void,
    open: boolean,
    overlayType: OverlayType,
    preSelectedItems: Array<Record<string, any>>,
    reloadOnOpen: boolean,
    title: string,
};

interface ListOverlaySelf {
    updateSelectionDisposer: () => void,
    readonly preSelectedItems: Array<Record<string, any>>,
    readonly listStore: ListStore,
    updateSelection: () => void,
    handleConfirm: () => void,
}

const ListOverlay = extendable(function ListOverlay(props: Props, self: ListOverlaySelf) {
    const {
        adapter,
        allowActivateForDisabledItems,
        confirmLoading,
        disabledIds,
        itemDisabledCondition,
        itemDisabledConditionData,
        onClose,
        open,
        overlayType,
        preSelectedItems,
        title,
    } = props;

    const listContainerClass = classNames(
        listOverlayStyles.adapterContainer,
        listOverlayStyles[overlayType],
        listOverlayStyles[adapter]
    );

    const listClass = classNames(
        listOverlayStyles.list,
        listOverlayStyles['adapter'],
        listOverlayStyles[adapter]
    );

    const list = (
        <div className={listContainerClass}>
            <div className={listClass}>
                <List
                    adapters={[adapter]}
                    allowActivateForDisabledItems={allowActivateForDisabledItems}
                    copyable={false}
                    deletable={false}
                    disabledIds={disabledIds}
                    itemDisabledCondition={itemDisabledCondition}
                    itemDisabledConditionData={itemDisabledConditionData}
                    movable={false}
                    orderable={false}
                    searchable={true}
                    store={self.listStore}
                />
            </div>
        </div>
    );

    if (overlayType === 'overlay') {
        return (
            <Overlay
                confirmDisabled={equals(toJS(preSelectedItems), toJS(self.listStore.selections))}
                confirmLoading={confirmLoading}
                confirmText={translate('sulu_admin.confirm')}
                onClose={onClose}
                onConfirm={self.handleConfirm}
                open={open}
                size="large"
                title={title}
            >
                {list}
            </Overlay>
        );
    }

    if (overlayType === 'dialog') {
        return (
            <Dialog
                cancelText={translate('sulu_admin.cancel')}
                confirmDisabled={equals(toJS(preSelectedItems), toJS(self.listStore.selections))}
                confirmLoading={confirmLoading}
                confirmText={translate('sulu_admin.confirm')}
                onCancel={onClose}
                onConfirm={self.handleConfirm}
                open={open}
                size="large"
                title={title}
            >
                {list}
            </Dialog>
        );
    }

    throw new Error('The "' + overlayType + '" overlayType does not exist in the ListOverlay.');
}, {
    defaultProps: {
        allowActivateForDisabledItems: true,
        clearSelectionOnClose: false,
        disabledIds: [],
        overlayType: 'overlay',
        preSelectedItems: [],
        reloadOnOpen: false,
    },
    setup(self) {
        self.updateSelection = () => {
            self.listStore.clearSelection();
            self.preSelectedItems.forEach((preSelectedItem) => {
                self.listStore.select(preSelectedItem);
            });
        };

        self.handleConfirm = () => {
            self.props.onConfirm();
        };

        self.updateSelectionDisposer = autorun(self.updateSelection);
    },
    methods: {
        get preSelectedItems(): Array<Record<string, any>> {
            return this.props.preSelectedItems;
        },

        componentDidUpdate(prevProps: Props) {
            const {clearSelectionOnClose, open, reloadOnOpen} = this.props;

            if (!this.listStore.loading && reloadOnOpen && prevProps.open === false && open === true) {
                this.listStore.reset();
                this.listStore.reload();
            }

            if (clearSelectionOnClose && prevProps.open === true && open === false) {
                this.listStore.clearSelection();
            }
        },

        get listStore(): ListStore {
            return this.props.listStore;
        },

        componentWillUnmount() {
            this.updateSelectionDisposer();
        },
    },
});

decorate(ListOverlay, {
    preSelectedItems: computed,
    listStore: computed,
    componentDidUpdate: action,
});

export default ListOverlay;
