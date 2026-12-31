import React from 'react';
import {computed, decorate, toJS} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {DropdownButton, Form} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import Email from './Email';
import Fax from './Fax';
import Phone from './Phone';
import SocialMedia from './SocialMedia';
import Website from './Website';
import type {ContactDetailsValue, Email as EmailType, Phone as PhoneType} from './types';

type Props = {
    onBlur: () => void,
    onChange: (value: ContactDetailsValue) => void,
    value: ContactDetailsValue,
};

interface ContactDetailsSelf {
    getEmptyEntry(type: string): any,
    addEntry: (type: string) => void,
    handleEmailAddClick: () => void,
    handlePhoneAddClick: () => void,
    handleWebsiteAddClick: () => void,
    handleFaxAddClick: () => void,
    handleSocialMediaAddClick: () => void,
    updateValue: (
        type: string,
        index: number,
        property: string,
        updatedValue?: string | null | undefined | number
    ) => void,
    handleEmailChange: (index: number, email?: string | null | undefined) => void,
    handlePhoneChange: (index: number, phone?: string | null | undefined) => void,
    handleWebsiteChange: (index: number, website?: string | null | undefined) => void,
    handleFaxChange: (index: number, fax?: string | null | undefined) => void,
    handleUsernameChange: (index: number, username?: string | null | undefined) => void,
    removeEntry: (type: string, removeIndex: number) => void,
    handleEmailRemove: (removeIndex: number) => void,
    handlePhoneRemove: (removeIndex: number) => void,
    handleWebsiteRemove: (removeIndex: number) => void,
    handleFaxRemove: (removeIndex: number) => void,
    handleSocialMediaRemove: (removeIndex: number) => void,
    handleEmailTypeChange: (index: number, type: number) => void,
    handlePhoneTypeChange: (index: number, type: number) => void,
    handleWebsiteTypeChange: (index: number, type: number) => void,
    handleFaxTypeChange: (index: number, type: number) => void,
    handleSocialMediaTypeChange: (index: number, type: number) => void,
    get emails(): Array<EmailType>,
    get phones(): Array<PhoneType>,
}

const ContactDetails = extendable(function ContactDetails(props: Props, self: ContactDetailsSelf) {
    const {onBlur, value} = props;

    const {faxes, socialMedia, websites} = value;

    return (
        <Form>
            {self.emails.map((email, index) => (
                <Email
                    email={email.email}
                    index={index}
                    key={index}
                    onBlur={onBlur}
                    onEmailChange={self.handleEmailChange}
                    onRemove={self.handleEmailRemove}
                    onTypeChange={self.handleEmailTypeChange}
                    type={email.emailType}
                />
            ))}
            {self.phones.map((phone, index) => (
                <Phone
                    index={index}
                    key={index}
                    onBlur={onBlur}
                    onPhoneChange={self.handlePhoneChange}
                    onRemove={self.handlePhoneRemove}
                    onTypeChange={self.handlePhoneTypeChange}
                    phone={phone.phone}
                    type={phone.phoneType}
                />
            ))}
            {faxes.map((fax, index) => (
                <Fax
                    fax={fax.fax}
                    index={index}
                    key={index}
                    onBlur={onBlur}
                    onFaxChange={self.handleFaxChange}
                    onRemove={self.handleFaxRemove}
                    onTypeChange={self.handleFaxTypeChange}
                    type={fax.faxType}
                />
            ))}
            {websites.map((website, index) => (
                <Website
                    index={index}
                    key={index}
                    onBlur={onBlur}
                    onRemove={self.handleWebsiteRemove}
                    onTypeChange={self.handleWebsiteTypeChange}
                    onWebsiteChange={self.handleWebsiteChange}
                    type={website.websiteType}
                    website={website.website}
                />
            ))}
            {socialMedia.map((socialMedia, index) => (
                <SocialMedia
                    index={index}
                    key={index}
                    onBlur={onBlur}
                    onRemove={self.handleSocialMediaRemove}
                    onTypeChange={self.handleSocialMediaTypeChange}
                    onUsernameChange={self.handleUsernameChange}
                    type={socialMedia.socialMediaType}
                    username={socialMedia.username}
                />
            ))}
            <Form.Field colSpan={6} label={translate('sulu_contact.contact_details')}>
                <DropdownButton icon="su-plus" label={translate('sulu_admin.add')}>
                    <DropdownButton.Item onClick={self.handleEmailAddClick}>
                        {translate('sulu_contact.email')}
                    </DropdownButton.Item>
                    <DropdownButton.Item onClick={self.handlePhoneAddClick}>
                        {translate('sulu_contact.phone')}
                    </DropdownButton.Item>
                    <DropdownButton.Item onClick={self.handleFaxAddClick}>
                        {translate('sulu_contact.fax')}
                    </DropdownButton.Item>
                    <DropdownButton.Item onClick={self.handleWebsiteAddClick}>
                        {translate('sulu_contact.website')}
                    </DropdownButton.Item>
                    <DropdownButton.Item onClick={self.handleSocialMediaAddClick}>
                        {translate('sulu_contact.social_media')}
                    </DropdownButton.Item>
                </DropdownButton>
            </Form.Field>
        </Form>
    );
}, {
    defaultProps: {
        value: {
            emails: [],
            faxes: [],
            phones: [],
            socialMedia: [],
            websites: [],
        },
    },
    setup(self) {
        self.addEntry = (type: string) => {
            const {onBlur, onChange, value} = self.props;
            onChange({...value, [type]: value[type].concat(self.getEmptyEntry(type))});
            onBlur();
        };

        self.handleEmailAddClick = () => {
            self.addEntry('emails');
        };

        self.handlePhoneAddClick = () => {
            self.addEntry('phones');
        };

        self.handleWebsiteAddClick = () => {
            self.addEntry('websites');
        };

        self.handleFaxAddClick = () => {
            self.addEntry('faxes');
        };

        self.handleSocialMediaAddClick = () => {
            self.addEntry('socialMedia');
        };

        self.updateValue = (
            type: string,
            index: number,
            property: string,
            updatedValue?: string | null | undefined | number
        ) => {
            const {onChange, value} = self.props;

            const newValue = toJS(value);
            const typeEntries = newValue[type];
            if (typeEntries[index] === undefined) {
                typeEntries[index] = self.getEmptyEntry(type);
            }

            typeEntries[index][property] = updatedValue;

            onChange(newValue);
        };

        self.handleEmailChange = (index: number, email?: string | null | undefined) => {
            self.updateValue('emails', index, 'email', email);
        };

        self.handlePhoneChange = (index: number, phone?: string | null | undefined) => {
            self.updateValue('phones', index, 'phone', phone);
        };

        self.handleWebsiteChange = (index: number, website?: string | null | undefined) => {
            self.updateValue('websites', index, 'website', website);
        };

        self.handleFaxChange = (index: number, fax?: string | null | undefined) => {
            self.updateValue('faxes', index, 'fax', fax);
        };

        self.handleUsernameChange = (index: number, username?: string | null | undefined) => {
            self.updateValue('socialMedia', index, 'username', username);
        };

        self.removeEntry = (type: string, removeIndex: number) => {
            const {onBlur, onChange, value} = self.props;

            onChange({...value, [type]: value[type].filter((email, index) => index !== removeIndex)});
            onBlur();
        };

        self.handleEmailRemove = (removeIndex: number) => {
            self.removeEntry('emails', removeIndex);
        };

        self.handlePhoneRemove = (removeIndex: number) => {
            self.removeEntry('phones', removeIndex);
        };

        self.handleWebsiteRemove = (removeIndex: number) => {
            self.removeEntry('websites', removeIndex);
        };

        self.handleFaxRemove = (removeIndex: number) => {
            self.removeEntry('faxes', removeIndex);
        };

        self.handleSocialMediaRemove = (removeIndex: number) => {
            self.removeEntry('socialMedia', removeIndex);
        };

        self.handleEmailTypeChange = (index: number, type: number) => {
            self.updateValue('emails', index, 'emailType', type);
            self.props.onBlur();
        };

        self.handlePhoneTypeChange = (index: number, type: number) => {
            self.updateValue('phones', index, 'phoneType', type);
            self.props.onBlur();
        };

        self.handleWebsiteTypeChange = (index: number, type: number) => {
            self.updateValue('websites', index, 'websiteType', type);
            self.props.onBlur();
        };

        self.handleFaxTypeChange = (index: number, type: number) => {
            self.updateValue('faxes', index, 'faxType', type);
            self.props.onBlur();
        };

        self.handleSocialMediaTypeChange = (index: number, type: number) => {
            self.updateValue('socialMedia', index, 'socialMediaType', type);
            self.props.onBlur();
        };
    },
    methods: {
        getEmptyEntry(type: string) {
            switch (type) {
                case 'emails':
                    return {email: undefined, emailType: Email.types[0].value};
                case 'phones':
                    return {phone: undefined, phoneType: Phone.types[0].value};
                case 'websites':
                    return {website: undefined, websiteType: Website.types[0].value};
                case 'faxes':
                    return {fax: undefined, faxType: Fax.types[0].value};
                case 'socialMedia':
                    return {socialMediaType: SocialMedia.types[0].value, username: undefined};
            }
        },

        get emails(): Array<EmailType> {
            const {value: {emails}} = this.props;

            if (emails.length === 0) {
                // @ts-ignore
                return [this.getEmptyEntry('emails')];
            }

            return emails;
        },

        get phones(): Array<PhoneType> {
            const {value: {phones}} = this.props;

            if (phones.length === 0) {
                // @ts-ignore
                return [this.getEmptyEntry('phones')];
            }

            return phones;
        },
    },
});

decorate(ContactDetails, {
    emails: computed,
    phones: computed,
});

export default ContactDetails;
