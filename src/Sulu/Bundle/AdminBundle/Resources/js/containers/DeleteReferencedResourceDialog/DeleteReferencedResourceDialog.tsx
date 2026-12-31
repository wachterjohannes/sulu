import React from 'react';
import {extendable} from '../../compat/extendable';
import Dialog from '../../components/Dialog';
import {translate} from '../../utils';
import ReferencingResources from './ReferencingResources';
import type {ReferencingResourcesData} from '../../types';

type Props = {
    allowDeletion: boolean,
    confirmLoading: boolean,
    onCancel: () => void,
    onConfirm: () => void,
    referencingResourcesData: ReferencingResourcesData | Array<ReferencingResourcesData>,
};

interface DeleteReferencedResourceDialogSelf {
    handleCancel: () => void,
    handleConfirm: () => void,
}

export default extendable(function DeleteReferencedResourceDialog(
    props: Props,
    self: DeleteReferencedResourceDialogSelf
) {
    const {allowDeletion, confirmLoading, referencingResourcesData} = props;

    return (
        <Dialog
            cancelText={translate('sulu_admin.cancel')}
            confirmLoading={confirmLoading}
            confirmText={allowDeletion ? translate('sulu_admin.delete') : translate('sulu_admin.ok')}
            onCancel={allowDeletion ? self.handleCancel : undefined}
            onConfirm={self.handleConfirm}
            open={true}
            title={allowDeletion
                ? translate('sulu_admin.delete_linked_warning_title')
                : translate('sulu_admin.item_not_deletable')
            }
        >
            <ReferencingResources
                allowDeletion={allowDeletion}
                referencingResourcesData={referencingResourcesData}
            />
        </Dialog>
    );
}, {
    defaultProps: {
        allowDeletion: true,
    },
    setup(self) {
        self.handleCancel = () => {
            const {onCancel} = self.props;

            onCancel();
        };

        self.handleConfirm = () => {
            const {allowDeletion, onCancel, onConfirm} = self.props;

            if (!allowDeletion) {
                onCancel();

                return;
            }

            onConfirm();
        };
    },
});
