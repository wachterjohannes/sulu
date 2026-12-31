import React from 'react';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Icon} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import twoFactorSetupOverlayStyles from './twoFactorSetupOverlay.scss';

const METHOD_ICONS = {
    email: 'su-envelope',
    google: 'su-mobile',
    totp: 'su-mobile',
};

type Props = {
    disabled: boolean,
    method: string,
    onClick: (method: string) => void,
};

interface TwoFactorMethodButtonSelf {
    handleClick: () => void,
}

const TwoFactorMethodButton = extendable(function TwoFactorMethodButton(props: Props, self: TwoFactorMethodButtonSelf) {
    const {disabled, method} = props;

    return (
        <button
            className={twoFactorSetupOverlayStyles.method}
            disabled={disabled}
            onClick={self.handleClick}
            type="button"
        >
            <Icon
                className={twoFactorSetupOverlayStyles.methodIcon}
                name={METHOD_ICONS[method] || 'su-lock'}
            />
            <span className={twoFactorSetupOverlayStyles.methodText}>
                <span className={twoFactorSetupOverlayStyles.methodTitle}>
                    {translate('sulu_security.two_factor_method_' + method)}
                </span>
                <span className={twoFactorSetupOverlayStyles.methodDescription}>
                    {translate('sulu_security.two_factor_method_' + method + '_description')}
                </span>
            </span>
            <Icon className={twoFactorSetupOverlayStyles.methodArrow} name="su-angle-right" />
        </button>
    );
}, {
    alwaysRenders: true,
    setup(self) {
        self.handleClick = () => {
            const {method, onClick} = self.props;

            onClick(method);
        };
    },
});

export default TwoFactorMethodButton;
