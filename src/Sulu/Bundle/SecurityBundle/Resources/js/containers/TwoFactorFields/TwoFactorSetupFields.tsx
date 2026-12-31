import React, {Fragment} from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Input} from 'sulu-admin-bundle/components';
import QRCodeImage from 'sulu-admin-bundle/components/QRCode/QRCodeImage';
import {translate} from 'sulu-admin-bundle/utils';
import styles from './twoFactorFields.scss';

type Props = {
    code: string | null | undefined,
    codeValid: boolean,
    hint: string,
    onCodeChange: (code?: string | null | undefined) => void,
    qrContent: string | null | undefined,
    secret: string | null | undefined,
    showSecret: boolean,
};

// shared by the profile field and the forced setup overlay, both of which guide the user
// through scanning a QR code (or skip that for methods without one) and entering the code
export default extendable(function TwoFactorSetupFields({
    code,
    codeValid,
    hint,
    onCodeChange,
    qrContent,
    secret,
    showSecret,
}: Props) {
    return (
        <div className={styles.setup}>
            <p className={styles.hint}>{hint}</p>
            {showSecret &&
                <Fragment>
                    <div className={styles.qrCode}>
                        <QRCodeImage size={168} value={qrContent || ''} />
                    </div>
                    <div className={styles.section}>
                        <div className={styles.label}>
                            {translate('sulu_security.two_factor_setup_manual_secret')}
                        </div>
                        <code className={styles.secret}>{secret}</code>
                    </div>
                </Fragment>
            }
            <div className={styles.section}>
                <div className={styles.label}>
                    {translate('sulu_admin.two_factor_verification_code')}
                </div>
                <div className={styles.codeInput}>
                    <Input
                        alignment="center"
                        autocomplete="one-time-code"
                        inputMode="numeric"
                        onChange={onCodeChange}
                        valid={codeValid}
                        value={code}
                    />
                </div>
            </div>
        </div>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        codeValid: true,
        showSecret: true,
    },
});
