import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Input} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import Field from './Field';
import type {ReactNode} from 'react';
import type {FormFieldTypes} from 'sulu-admin-bundle/types';

type Props = {
    index: number,
    onBlur: () => void,
    onRemove: (index: number) => void,
    onTypeChange: (index: number, type: number) => void,
    onUsernameChange: (index: number, fax?: string | null | undefined) => void,
    type: number,
    username: string | null | undefined,
};

interface SocialMediaSelf {
    handleInputChange: (username?: string | null | undefined) => void,
}

const SocialMediaField = extendable(function SocialMedia(props: Props, self: SocialMediaSelf): ReactNode {
    const {index, onBlur, onRemove, onTypeChange, type, username} = props;

    return (
        <Field
            index={index}
            label={translate('sulu_contact.social_media')}
            onRemove={onRemove}
            onTypeChange={onTypeChange}
            type={type}
            types={SocialMediaField.types}
        >
            <Input icon="su-user" onBlur={onBlur} onChange={self.handleInputChange} value={username} />
        </Field>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleInputChange = (username?: string | null | undefined) => {
            const {index, onUsernameChange} = self.props;

            onUsernameChange(index, username);
        };
    },
    statics: {
        types: [] as FormFieldTypes,
    },
});

export default SocialMediaField;
