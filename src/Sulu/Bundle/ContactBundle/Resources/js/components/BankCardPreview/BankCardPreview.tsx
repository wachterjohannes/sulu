import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import bankCardPreviewStyles from './bankCardPreview.scss';

type Props = {
    bankName: string | null | undefined,
    bic: string,
    iban: string,
};

export default extendable(function BankCardPreview({bankName, bic, iban}: Props) {
    return (
        <section className={bankCardPreviewStyles.bankCardPreview}>
            <div className={bankCardPreviewStyles.bankName}>
                <strong>{bankName || '\u00a0'}</strong>
            </div>

            {iban}<br />
            {bic}
        </section>
    );
}, {
    alwaysRenders: true,
});
