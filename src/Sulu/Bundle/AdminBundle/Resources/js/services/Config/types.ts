/** The configuration which "Admin/main.html.twig" passes to the application. */
export type AdminConfig = {
    appVersion: string | null,
    endpoints: {
        config: string,
        /** Only set if trusted hosts are configured. */
        forgotPasswordReset: string,
        has_single_sign_on: boolean,
        items: string,
        loginCheck: string,
        logout: string,
        profileSettings: string,
        resetPassword: string,
        routing: string,
        translations: string,
        /** Only set if two factor authentication is available. */
        twoFactorLoginCheck: string,
        [key: string]: unknown,
    },
    fallbackLocale: string,
    hasSingleSignOn: boolean,
    initialLoginState: boolean,
    passwordInfoTranslationKey: string | null,
    passwordPattern: string | null,
    suluVersion: string,
    translations: Array<string>,
    /** Projects can add their own values by overriding the template. */
    [key: string]: unknown,
};
