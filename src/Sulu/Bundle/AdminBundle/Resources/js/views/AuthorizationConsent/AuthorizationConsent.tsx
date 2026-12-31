import React from 'react';
import {action, extendObservable} from 'mobx';
import symfonyRouting from 'fos-jsrouting/router';
import {extendable} from '../../compat/extendable';
import Button from '../../components/Button';
import Loader from '../../components/Loader';
import Snackbar from '../../components/Snackbar';
import Requester from '../../services/Requester';
import RequestPromise from '../../services/Requester/RequestPromise';
import {translate} from '../../utils/Translator';
import authorizationConsentStyles from './authorizationConsent.scss';
import type {ViewProps} from '../../containers/ViewRenderer';

type Scope = {
    id: string,
    label: string,
};

type ConsentDetails = {
    clientName: string,
    redirectUri?: string,
    scopes: Array<Scope>,
};

function parseConsentDetails(response: Record<string, any>): ConsentDetails {
    const {clientName, redirectUri, scopes} = response;

    if (typeof clientName !== 'string') {
        throw new Error('The authorization consent response must contain a "clientName" string!');
    }

    if (!Array.isArray(scopes)) {
        throw new Error('The authorization consent response must contain a "scopes" array!');
    }

    return {
        clientName,
        redirectUri: typeof redirectUri === 'string' ? redirectUri : undefined,
        scopes,
    };
}

type Self = {
    consentDetails: ConsentDetails | null | undefined,
    decisionRequest: RequestPromise<Record<string, any>> | null | undefined,
    decisionUrl: string,
    detailsRequest: RequestPromise<Record<string, any>> | null | undefined,
    detailsUrl: string,
    error: boolean,
    handleApprove: () => void,
    handleDeny: () => void,
    loading: boolean,
    props: ViewProps,
    requestId: string,
    resolveRouteUrl: (optionName: string) => string,
    savingDecision: boolean | null | undefined,
    submitDecision: (approved: boolean) => void,
};

/**
 * @experimental We can not yet give BC Promise for this new component in Sulu 3.0.
 */
export default extendable(function AuthorizationConsent(props: ViewProps, self: Self) {
    const {consentDetails, error, loading, savingDecision} = self;

    if (loading) {
        return (
            <div className={authorizationConsentStyles.loader}>
                <Loader size={40} />
            </div>
        );
    }

    if (!consentDetails) {
        return (
            <div className={authorizationConsentStyles.authorizationConsent}>
                <Snackbar
                    message={translate('sulu_admin.authorization_consent_error')}
                    type="error"
                />
            </div>
        );
    }

    const {clientName, redirectUri, scopes} = consentDetails;

    return (
        <section className={authorizationConsentStyles.authorizationConsent}>
            <div className={authorizationConsentStyles.content}>
                <h1>{translate('sulu_admin.authorization_consent_title')}</h1>
                <p className={authorizationConsentStyles.description}>
                    {translate('sulu_admin.authorization_consent_description', {clientName})}
                </p>

                <dl className={authorizationConsentStyles.metadata}>
                    <dt>{translate('sulu_admin.authorization_consent_application')}</dt>
                    <dd>{clientName}</dd>
                    {redirectUri &&
                        <>
                            <dt>{translate('sulu_admin.authorization_consent_redirect_uri')}</dt>
                            <dd>{redirectUri}</dd>
                        </>
                    }
                </dl>

                {scopes.length > 0 &&
                    <div className={authorizationConsentStyles.scopes}>
                        <h2>{translate('sulu_admin.authorization_consent_scopes')}</h2>
                        <ul className={authorizationConsentStyles.scopeList}>
                            {scopes.map((scope) => (
                                <li className={authorizationConsentStyles.scope} key={scope.id}>
                                    {scope.label}
                                </li>
                            ))}
                        </ul>
                    </div>
                }

                {error &&
                    <div className={authorizationConsentStyles.notification}>
                        <Snackbar
                            message={translate('sulu_admin.authorization_consent_decision_error')}
                            type="error"
                        />
                    </div>
                }

                <div className={authorizationConsentStyles.actions}>
                    <Button
                        disabled={savingDecision !== undefined}
                        loading={savingDecision === false}
                        onClick={self.handleDeny}
                        skin="secondary"
                    >
                        {translate('sulu_admin.authorization_consent_deny')}
                    </Button>
                    <Button
                        disabled={savingDecision !== undefined}
                        loading={savingDecision === true}
                        onClick={self.handleApprove}
                        skin="primary"
                    >
                        {translate('sulu_admin.authorization_consent_approve')}
                    </Button>
                </div>
            </div>
        </section>
    );
}, {
    methods: {
        componentDidMount() {
            this.detailsRequest = Requester.get(this.detailsUrl);
            this.detailsRequest
                .then(action((response) => {
                    this.detailsRequest = undefined;
                    this.consentDetails = parseConsentDetails(response);
                    this.error = false;
                    this.loading = false;
                }))
                .catch(action((error) => {
                    if (error && error.name === 'AbortError') {
                        return;
                    }

                    this.detailsRequest = undefined;
                    this.error = true;
                    this.loading = false;
                }));
        },

        componentWillUnmount() {
            if (this.detailsRequest) {
                this.detailsRequest.abort();
            }

            if (this.decisionRequest) {
                this.decisionRequest.abort();
            }
        },

        get requestId(): string {
            const {requestId} = this.props.router.attributes;
            if (typeof requestId !== 'string') {
                throw new Error('The "requestId" router attribute must be a string!');
            }

            return requestId;
        },

        get detailsUrl(): string {
            return this.resolveRouteUrl('detailsRoute');
        },

        get decisionUrl(): string {
            return this.resolveRouteUrl('decisionRoute');
        },

        resolveRouteUrl(optionName: string): string {
            const routeName = this.props.route.options[optionName];
            if (typeof routeName !== 'string') {
                throw new Error('The "' + optionName + '" route option must be a string!');
            }

            return symfonyRouting.generate(routeName, {requestId: this.requestId});
        },
    },
    setup(self) {
        extendObservable(self, {
            consentDetails: undefined,
            error: false,
            loading: true,
            savingDecision: undefined,
        });

        self.handleApprove = () => {
            self.submitDecision(true);
        };

        self.handleDeny = () => {
            self.submitDecision(false);
        };

        self.submitDecision = action((approved: boolean) => {
            self.error = false;
            self.savingDecision = approved;

            self.decisionRequest = Requester.post(self.decisionUrl, {approved});
            self.decisionRequest
                .then((response) => {
                    self.decisionRequest = undefined;

                    const {redirectUrl} = response;
                    if (typeof redirectUrl !== 'string') {
                        throw new Error('The authorization consent response must contain a "redirectUrl" string!');
                    }

                    window.location.assign(redirectUrl);
                })
                .catch(action((error) => {
                    if (error && error.name === 'AbortError') {
                        return;
                    }

                    self.decisionRequest = undefined;
                    self.error = true;
                    self.savingDecision = undefined;
                }));
        });
    },
});
