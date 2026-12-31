import React, {Fragment} from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {translate} from 'sulu-admin-bundle/utils';
import addressCardPreviewStyles from './addressCardPreview.scss';

type Props = {
    billingAddress: boolean,
    city: string | null | undefined,
    country: string | null | undefined,
    deliveryAddress: boolean,
    number: string | null | undefined,
    primaryAddress: boolean,
    state: string | null | undefined,
    street: string | null | undefined,
    title: string | null | undefined,
    type: string,
    zip: string | null | undefined,
};

export default extendable(function AddressCardPreview({
    billingAddress,
    city,
    country,
    deliveryAddress,
    number,
    primaryAddress,
    state,
    street,
    title,
    type,
    zip,
}: Props) {
    const flags = [
        type,
        primaryAddress ? translate('sulu_contact.primary_address') : null,
        billingAddress ? translate('sulu_contact.billing_address') : null,
        deliveryAddress ? translate('sulu_contact.delivery_address') : null,
    ].filter((element) => element !== null);

    return (
        <section className={addressCardPreviewStyles.addressCardPreview}>
            <div className={addressCardPreviewStyles.title}>
                <strong>{title || '\u00a0'}</strong>
            </div>

            <div className={addressCardPreviewStyles.flags}>
                {flags.join('・')}
            </div>

            {(street || number) && <Fragment>{street} {number}<br /></Fragment>}
            {(city || zip) && <Fragment>{zip} {city}<br /></Fragment>}
            {state && <Fragment>{state}<br /></Fragment>}
            {country}
        </section>
    );
}, {
    alwaysRenders: true,
});
