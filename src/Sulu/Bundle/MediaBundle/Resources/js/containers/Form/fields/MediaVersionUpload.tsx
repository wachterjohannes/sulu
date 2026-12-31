import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {ResourceStore} from 'sulu-admin-bundle/stores';
import {ResourceFormStore} from 'sulu-admin-bundle/containers';
import MediaVersionUploadComponent from '../../MediaVersionUpload';
import type {FieldTypeProps} from 'sulu-admin-bundle/types';

interface MediaVersionUploadSelf {
    resourceStore: ResourceStore,
}

const MediaVersionUpload = extendable(function MediaVersionUpload(
    props: FieldTypeProps<void>,
    self: MediaVersionUploadSelf
) {
    return (
        <MediaVersionUploadComponent
            onSuccess={props.onSuccess}
            resourceStore={self.resourceStore}
        />
    );
}, {
    alwaysRenders: true,
    setup(self) {
        const {formInspector} = self.props;

        const formStore = formInspector.formStore;
        if (!(formStore instanceof ResourceFormStore)) {
            throw new Error('The MediaVersionUpload field needs a ResourceFormStore instance!');
        }

        self.resourceStore = formStore.resourceStore;

        const locale = self.resourceStore.locale;
        if (!locale) {
            throw new Error('The resourceStore for the MediaVersionUpload must have a locale');
        }
    },
});

export default MediaVersionUpload;
