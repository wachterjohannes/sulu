import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Url} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import Field from './Field';
import type {ReactNode} from 'react';
import type {FormFieldTypes} from 'sulu-admin-bundle/types';

type Props = {
    index: number,
    onBlur: () => void,
    onRemove: (index: number) => void,
    onTypeChange: (index: number, type: number) => void,
    onWebsiteChange: (index: number, website?: string | null | undefined) => void,
    type: number,
    website: string | null | undefined,
};

interface WebsiteSelf {
    handleUrlChange: (url?: string | null | undefined) => void,
}

const WebsiteField = extendable(function Website(props: Props, self: WebsiteSelf): ReactNode {
    const {index, onBlur, onRemove, onTypeChange, type, website} = props;

    return (
        <Field
            index={index}
            label={translate('sulu_contact.website')}
            onRemove={onRemove}
            onTypeChange={onTypeChange}
            type={type}
            types={WebsiteField.types}
        >
            <Url onBlur={onBlur} onChange={self.handleUrlChange} value={website} />
        </Field>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleUrlChange = (url?: string | null | undefined) => {
            const {index, onWebsiteChange} = self.props;

            onWebsiteChange(index, url);
        };
    },
    statics: {
        types: [] as FormFieldTypes,
    },
});

export default WebsiteField;
