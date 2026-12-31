import React, {Fragment} from 'react';
import classNames from 'classnames';
import {action, extendObservable, toJS} from 'mobx';
import equals from 'fast-deep-equal';
import {extendable} from '../../compat/extendable';
import SingleSelect from '../../components/SingleSelect/SingleSelect';
import Icon from '../../components/Icon';
import Loader from '../../components/Loader';
import linkStyles from '../Form/fields/link.scss';
import {ResourceRequester} from '../../services';
import linkTypeRegistry from './registries/linkTypeRegistry';
import type {LinkValue} from './types';
import type {IObservableValue} from 'mobx';

type Props = {
    disabled?: boolean,
    enableAnchor?: boolean | null | undefined,
    enableQuery?: boolean | null | undefined,
    enableRel?: boolean | null | undefined,
    enableTarget?: boolean | null | undefined,
    enableTitle?: boolean | null | undefined,
    excludedTypes: string[],
    locale: IObservableValue<string>,
    onChange: (value?: LinkValue | null | undefined) => void,
    onFinish: () => void,
    types?: string[],
    value: LinkValue | null | undefined,
};

const DEFAULT_TARGET = '_self';

type Self = {
    changeValue: (
        provider?: string | null | undefined,
        href?: string | null | undefined | number,
        title?: string | null | undefined,
        target?: string | null | undefined,
        anchor?: string | null | undefined,
        query?: string | null | undefined,
        rel?: string | null | undefined
    ) => void,
    closeOverlay: () => void,
    handleOverlayAnchorChange: (anchor?: string | null | undefined) => void,
    handleOverlayClose: () => void,
    handleOverlayConfirm: () => void,
    handleOverlayHrefChange: (href?: string | null | undefined | number) => void,
    handleOverlayQueryChange: (query?: string | null | undefined) => void,
    handleOverlayRelChange: (rel?: string | null | undefined) => void,
    handleOverlayTargetChange: (target?: string | null | undefined) => void,
    handleOverlayTitleChange: (title?: string | null | undefined) => void,
    handleProviderChange: (provider: string) => void,
    handleRemoveClick: () => void,
    handleTitleClick: () => void,
    load: (value?: LinkValue | null | undefined) => void,
    openedOverlayProvider: string | null | undefined,
    openOverlay: (provider?: string | null | undefined) => void,
    overlayAnchor: string | null | undefined,
    overlayHref: string | null | undefined | number,
    overlayQuery: string | null | undefined,
    overlayRel: string | null | undefined,
    overlayTarget: string | null | undefined,
    overlayTitle: string | null | undefined,
    props: Props,
    titleLoading: boolean,
    titleParts: Array<string | number>,
};

export default extendable(function Link(props: Props, self: Self) {
    const {
        disabled,
        locale,
        enableAnchor,
        enableQuery,
        enableTarget,
        enableTitle,
        enableRel,
        types,
        excludedTypes,
        value,
    } = props;
    const {
        href, provider,
    } = value || {};

    const itemClass = classNames(
        linkStyles.item,
        {
            [linkStyles.clickable]: !disabled || !href,
            [linkStyles.disabled]: disabled,
        }
    );

    let allowedTypes = linkTypeRegistry.getKeys().filter((key) => !excludedTypes.includes(key));
    if (types !== undefined && types.length > 0) {
        allowedTypes = allowedTypes.filter((key) => types.length > 0 && types.includes(key));
    }

    return (
        <Fragment>
            <div className={linkStyles.link}>
                <div className={linkStyles.provider}>
                    <SingleSelect
                        disabled={!!disabled}
                        onChange={self.handleProviderChange}
                        skin="flat"
                        value={provider}
                    >
                        {allowedTypes.map((key) => (
                            <SingleSelect.Option key={key} value={key}>
                                {linkTypeRegistry.getTitle(key)}
                            </SingleSelect.Option>
                        ))}
                    </SingleSelect>
                </div>
                <div className={linkStyles.itemContainer}>
                    <div className={itemClass} onClick={disabled ? undefined : self.handleTitleClick} role="button">
                        {self.titleLoading && '…'}
                        {!self.titleLoading && value && self.titleParts.length > 0 && (
                            <div className={linkStyles.columnList}>
                                {self.titleParts.map((titlePart, index) => (
                                    <span
                                        className={linkStyles.itemColumn}
                                        key={index}
                                        style={{
                                            width: 100 / self.titleParts.length + '%',
                                        }}
                                    >
                                        {titlePart}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                    {!self.titleLoading && !disabled
                        && <button
                            className={linkStyles.removeButton}
                            onClick={self.handleRemoveClick}
                            type="button"
                        >
                            <Icon name="su-trash-alt" />
                        </button>
                    }
                    {self.titleLoading
                        && <Loader className={linkStyles.loader} size={14} />
                    }
                </div>
            </div>
            {linkTypeRegistry.getKeys().map((key) => {
                const LinkOverlay = linkTypeRegistry.getOverlay(key);

                return (
                    <LinkOverlay
                        anchor={self.overlayAnchor}
                        href={self.openedOverlayProvider === key ? self.overlayHref : undefined}
                        key={key}
                        locale={locale}
                        onAnchorChange={enableAnchor ? self.handleOverlayAnchorChange : undefined}
                        onCancel={self.handleOverlayClose}
                        onConfirm={self.handleOverlayConfirm}
                        onHrefChange={self.handleOverlayHrefChange}
                        onQueryChange={enableQuery ? self.handleOverlayQueryChange : undefined}
                        onRelChange={enableRel ? self.handleOverlayRelChange : undefined}
                        onTargetChange={enableTarget ? self.handleOverlayTargetChange : undefined}
                        onTitleChange={enableTitle ? self.handleOverlayTitleChange : undefined}
                        open={self.openedOverlayProvider === key}
                        options={linkTypeRegistry.getOptions(key)}
                        query={self.overlayQuery}
                        rel={self.overlayRel}
                        target={self.overlayTarget}
                        title={self.overlayTitle}
                    />
                );
            })}
        </Fragment>
    );
}, {
    defaultProps: {
        disabled: false,
        enableAnchor: false,
        enableQuery: false,
        enableRel: false,
        enableTarget: false,
        enableTitle: false,
        excludedTypes: [],
        types: [],
    },
    methods: {
        componentDidUpdate(prevProps: Props) {
            const {value} = this.props;

            if (!equals(toJS(prevProps.value), toJS(value))) {
                this.load(value);
            }
        },
    },
    setup(self) {
        extendObservable(self, {
            openedOverlayProvider: undefined,
            overlayHref: undefined,
            overlayTitle: undefined,
            overlayRel: undefined,
            overlayTarget: DEFAULT_TARGET,
            overlayAnchor: undefined,
            overlayQuery: undefined,
            titleParts: [],
            titleLoading: false,
        });

        self.load = action((value?: LinkValue | null | undefined) => {
            if (!value) {
                self.titleParts = [];

                return;
            }

            const {href, provider} = value;
            if (!provider) {
                self.titleParts = href ? [href] : [];

                return;
            }

            const options = linkTypeRegistry.getOptions(provider);
            if (!options?.displayProperties?.length) {
                self.titleParts = href ? [href] : [];

                return;
            }

            self.titleParts = [];

            self.titleLoading = true;
            ResourceRequester.get(options.resourceKey, {
                id: value.href,
                locale: self.props.locale,
            }).then(action((data: Record<string, any>) => {
                self.titleParts = Object.keys(data)
                    .filter((key) => (options.displayProperties || []).includes(key))
                    .reduce<Array<string | number>>((titleParts, key) => {
                        titleParts.unshift(data[key]);

                        return titleParts;
                    }, []);

                self.titleLoading = false;
            })).catch(action((error) => {
                if (error.status !== 404) {
                    return Promise.reject(error);
                }

                self.titleParts = [];
                self.titleLoading = false;
            }));
        });

        self.handleRemoveClick = action(() => {
            const {onChange, onFinish} = self.props;

            // clear the whole value instead of an object with only undefined properties, otherwise old
            // sub-property values (e.g. target, anchor) are not properly cleared when the field is saved
            onChange(undefined);
            onFinish();
        });

        self.handleTitleClick = action(() => {
            const {
                value,
            } = self.props;
            const {
                provider,
            } = value || {};

            self.openOverlay(provider);
        });

        self.handleOverlayConfirm = action(() => {
            if (!self.overlayHref) {
                return;
            }
            self.changeValue(
                self.openedOverlayProvider,
                self.overlayHref,
                self.overlayTitle,
                self.overlayTarget,
                self.overlayAnchor,
                self.overlayQuery,
                self.overlayRel
            );
            self.closeOverlay();
        });

        self.handleOverlayClose = action(() => {
            self.closeOverlay();
        });

        self.handleProviderChange = action((provider: string) => {
            self.openOverlay(provider);
        });

        self.handleOverlayAnchorChange = action((anchor?: string | null | undefined) => {
            self.overlayAnchor = anchor;
        });

        self.handleOverlayQueryChange = action((query?: string | null | undefined) => {
            self.overlayQuery = query;
        });

        self.handleOverlayTargetChange = action((target?: string | null | undefined) => {
            self.overlayTarget = target;
        });

        self.handleOverlayTitleChange = action((title?: string | null | undefined) => {
            self.overlayTitle = title;
        });

        self.handleOverlayRelChange = action((rel?: string | null | undefined) => {
            self.overlayRel = rel;
        });

        self.handleOverlayHrefChange = action((href?: string | null | undefined | number) => {
            self.overlayHref = href;
        });

        self.closeOverlay = () => {
            self.openedOverlayProvider = undefined;
        };

        self.openOverlay = (provider?: string | null | undefined) => {
            const {
                value,
            } = self.props;
            const {
                provider: currentProvider, title, href, target = DEFAULT_TARGET, anchor, query, rel,
            } = value || {};

            self.overlayHref = currentProvider === provider ? href : undefined;
            self.overlayTarget = target;
            self.overlayTitle = title;
            self.overlayAnchor = anchor;
            self.overlayQuery = query;
            self.overlayRel = rel;

            self.openedOverlayProvider = provider;
        };

        self.changeValue = (
            provider?: string | null | undefined,
            href?: string | null | undefined | number,
            title?: string | null | undefined,
            target?: string | null | undefined,
            anchor?: string | null | undefined,
            query?: string | null | undefined,
            rel?: string | null | undefined
        ) => {
            const {
                onChange, onFinish, enableTarget, enableTitle, enableAnchor, enableQuery, enableRel, locale,
            } = self.props;

            onChange(
                {
                    provider,
                    target: enableTarget ? target : undefined,
                    anchor: enableAnchor ? anchor : undefined,
                    query: enableQuery ? query : undefined,
                    href,
                    title: enableTitle ? title : undefined,
                    rel: enableRel ? rel : undefined,
                    // the value of the observable
                    locale: toJS(locale) as unknown as string,
                }
            );
            onFinish();
        };

        self.load(self.props.value);
    },
});
