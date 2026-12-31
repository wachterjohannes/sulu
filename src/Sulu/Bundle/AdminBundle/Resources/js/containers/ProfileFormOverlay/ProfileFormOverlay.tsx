import {action, decorate, observable} from 'mobx';
import React from 'react';
import {extendable} from '../../compat/extendable';
import FormOverlay from '../../containers/FormOverlay';
import userStore from '../../stores/userStore';
import {translate} from '../../utils/Translator';
import ResourceFormStore from '../Form/stores/ResourceFormStore';
import ResourceStore from '../../stores/ResourceStore';

type Props = {
    onClose: () => void,
    open: boolean,
};

const FORM_KEY = 'profile_details';
const RESOURCE_KEY = 'profile';

interface ProfileFormOverlaySelf {
    formStore: ResourceFormStore,
    updateFormStoreInstance(): void,
    handleConfirm: () => void,
}

const ProfileFormOverlay = extendable(function ProfileFormOverlay(props: Props, self: ProfileFormOverlaySelf) {
    const {onClose, open} = props;

    if (!self.formStore) {
        return null;
    }

    return (
        <FormOverlay
            confirmDisabled={!self.formStore.dirty}
            confirmText={translate('sulu_admin.save')}
            formStore={self.formStore}
            onClose={onClose}
            onConfirm={self.handleConfirm}
            open={open}
            size="large"
            title={translate('sulu_admin.edit_profile')}
        />
    );
}, {
    setup(self) {
        self.handleConfirm = () => {
            userStore.setFullName(self.formStore.data.firstName + ' ' + self.formStore.data.lastName);
            self.props.onClose();
        };
    },
    methods: {
        formStore: undefined,

        componentDidMount() {
            this.updateFormStoreInstance();
        },

        componentDidUpdate(prevProps: Props) {
            const {open} = this.props;

            if (prevProps.open === false && open === true) {
                this.updateFormStoreInstance();
            }
        },

        componentWillUnmount() {
            if (this.formStore) {
                this.formStore.destroy();
            }
        },

        updateFormStoreInstance() {
            if (this.formStore) {
                this.formStore.destroy();
            }

            // pass "-" as placeholder-id to the ResourceStore to load the existing profile data from the server
            this.formStore = new ResourceFormStore(new ResourceStore(RESOURCE_KEY, '-'), FORM_KEY);
        },
    },
});

decorate(ProfileFormOverlay, {
    formStore: observable,
    updateFormStoreInstance: action,
});

export default ProfileFormOverlay;
