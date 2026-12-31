import {action, computed, observable} from 'mobx';
import jexl from 'jexl';
import symfonyRouting from 'fos-jsrouting/router';
import {assertRequiredOptions, getOption, getRequiredOption} from '../../../services/optionValidator';
import {
    ACCOUNT_LIMIT_MESSAGE_KEYS,
    getAccountLimitContactEmail,
} from '../../../containers/AiApplication/accountLimits';
import {translate} from '../../../utils';
import ResourceStore from '../../../stores/ResourceStore';
import Router from '../../../services/Router';
import AbstractFormToolbarAction from './AbstractFormToolbarAction';
import type {ResourceFormStore} from '../../../containers';
import type {FormView} from '../Form';
import type {ToolbarErrorType} from '../../../containers/Toolbar/types';

// conditions the platform reports as temporary, where trying again is the sensible reaction
const TEMPORARY_MESSAGE_KEYS = ['sulu_ai.ai_request_failed', 'sulu_ai.ai_response_invalid'];

/**
 * Shared transport and dialog plumbing for toolbar actions that call an AI generation
 * endpoint through the "content" + "data" request shape. Concrete subclasses decide what
 * happens with the response.
 *
 * @experimental We can not yet give BC Promise for this new component in Sulu 2.6.
 */
export default class AbstractGenerateFormStoreToolbarAction extends AbstractFormToolbarAction {
    @observable loading = false;
    @observable showDialog = false;

    // implemented by the concrete subclass, declared here so getToolbarItemConfig() type-checks
    handleClick: () => Promise<any> | null | undefined;

    constructor(
        resourceFormStore: ResourceFormStore,
        form: FormView,
        router: Router,
        locales: Array<string> | null | undefined,
        options: {[key: string]: unknown},
        parentResourceStore: ResourceStore
    ) {
        super(
            resourceFormStore,
            form,
            router,
            locales,
            options,
            parentResourceStore
        );

        assertRequiredOptions(options, [
            'icon',
            'route',
            'contentExpressions',
            'dialogKey',
            'dialogTitle',
            'dialogDescription',
        ]);

        if (!Array.isArray(options.contentExpressions)) {
            throw new Error('contentExpressions must be an array of objects with get and path properties');
        }
    }

    @computed get label() {
        return getRequiredOption(this.options, 'label', 'string');
    }

    @computed get icon() {
        return getRequiredOption(this.options, 'icon', 'string');
    }

    @computed get formKey() {
        return getOption(this.options, 'formKey', 'string');
    }

    @computed get dialogCancelText() {
        return getRequiredOption(this.options, 'dialogCancelText', 'string');
    }

    @computed get dialogKey() {
        return getRequiredOption(this.options, 'dialogKey', 'string');
    }

    @computed get dialogOkText() {
        return getRequiredOption(this.options, 'dialogOkText', 'string');
    }

    @computed get dialogTitle() {
        return getRequiredOption(this.options, 'dialogTitle', 'string');
    }

    @computed get dialogDescription() {
        return getRequiredOption(this.options, 'dialogDescription', 'string');
    }

    @computed get contentExpressions(): Array<{ get: string, path: string, property: string }> {
        return getRequiredOption(this.options, 'contentExpressions', 'array');
    }

    @computed get formMetadataOptionsExpressions(): Array<{ get: string, property: string }> | null | undefined {
        return getOption(this.options, 'formMetadataOptionsExpressions', 'array');
    }

    getToolbarItemConfig() {
        return {
            type: 'button' as const,
            label: this.label,
            icon: this.icon,
            onClick: this.handleClick,
            loading: this.loading,
        };
    }

    async evaluateJexl(expression: string, context?: any) {
        return await jexl.eval(expression, context);
    }

    getExpressionContext() {
        return {
            ...this.resourceFormStore.data,
            _locale: this.resourceFormStore.locale?.get(),
        };
    }

    async getCurrentContent() {
        const context = this.getExpressionContext();

        const content = {};
        for (const expr of this.contentExpressions) {
            if (expr.get) {
                content[expr.property] = await this.evaluateJexl(expr.get, context);
            }
        }

        return content;
    }

    async getFormMetadataOptions() {
        const formMetadataOptionsExpressions = this.formMetadataOptionsExpressions;
        if (!formMetadataOptionsExpressions) {
            return undefined;
        }

        const context = this.getExpressionContext();
        const metadataOptions: Record<string, unknown> = {};

        for (const expr of formMetadataOptionsExpressions) {
            if (expr.get) {
                metadataOptions[expr.property] = await this.evaluateJexl(expr.get, context);
            }
        }

        return metadataOptions;
    }

    hasExistingContent(content: Record<string, any>) {
        return Object.values(content).some((value) => value);
    }

    buildRequestUrl() {
        const {
            locale,
            data: {id},
        } = this.resourceFormStore;

        return symfonyRouting.generate(this.options.route as string, {
            id,
            locale: locale?.get(),
            ...(this.resourceFormStore.options?.webspace ? {webspaceKey: this.resourceFormStore.options.webspace} : {}),
            ...(this.options.routeParams || {}),
        });
    }

    async getErrorData(error?: any): Promise<{messageKey?: string}> {
        if (error && typeof error.json === 'function') {
            try {
                const data = await error.json();

                if (data && typeof data === 'object') {
                    return data;
                }
            } catch (e) {
                // Fall through to the generic object fallback below.
            }
        }

        if (error && typeof error === 'object') {
            return error;
        }

        return {};
    }

    retryWarning: ToolbarErrorType | null | undefined;

    isTemporaryMessageKey(messageKey?: string | null | undefined): boolean {
        return !!messageKey && TEMPORARY_MESSAGE_KEYS.includes(messageKey);
    }

    isAccountLimitMessageKey(messageKey?: string | null | undefined): boolean {
        return !!messageKey && ACCOUNT_LIMIT_MESSAGE_KEYS.includes(messageKey);
    }

    @action clearRetryWarning = () => {
        if (this.retryWarning) {
            this.form.warnings = this.form.warnings.filter((warning) => warning !== this.retryWarning);
            this.retryWarning = undefined;
        }
    };

    /**
     * @param onRetry called when the user clicks "try again" on a temporary-failure warning;
     *                omit it to fall through to the generic terminal error instead.
     */
    @action setError = (messageKey?: string | null | undefined, onRetry?: (() => void) | null | undefined) => {
        if (this.isTemporaryMessageKey(messageKey) && onRetry) {
            this.form.warnings = [...this.form.warnings, {
                title: translate('sulu_admin.request_failed'),
                message: translate('sulu_admin.request_failed_description'),
                actions: [{label: translate('sulu_admin.try_again'), onClick: onRetry}],
            }];
            // the observable array wraps what it stores, so the reference to remove has to come out of it
            this.retryWarning = this.form.warnings[this.form.warnings.length - 1];

            return;
        }

        if (messageKey && this.isAccountLimitMessageKey(messageKey)) {
            const contactEmail = getAccountLimitContactEmail();

            this.form.errors = [...this.form.errors, {
                title: translate(messageKey),
                message: translate(messageKey + '_description'),
                actions: contactEmail
                    ? [{
                        label: translate('sulu_admin.contact_admin'),
                        onClick: () => {
                            window.location.href = 'mailto:' + contactEmail;
                        },
                    }]
                    : undefined,
            }];

            return;
        }

        this.form.errors = [...this.form.errors, translate(messageKey || 'sulu_admin.error')];
    };

    handleDialogClose = () => {
        this.closeDialog();
    };

    @action closeDialog = () => {
        this.showDialog = false;
    };

    @action openDialog = () => {
        this.showDialog = true;
    };
}
