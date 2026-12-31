import React from 'react';
import {action, computed, decorate, observable, reaction, toJS, when} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import debounce from 'debounce';
import classNames from 'classnames';
import equals from 'fast-deep-equal';
import {DatePicker, Form, Loader, Toolbar} from 'sulu-admin-bundle/components';
import {ResourceFormStore, sidebarStore} from 'sulu-admin-bundle/containers';
import {Router} from 'sulu-admin-bundle/services';
import {ResourceListStore} from 'sulu-admin-bundle/stores';
import {translate} from 'sulu-admin-bundle/utils';
import {webspaceStore} from 'sulu-page-bundle/stores';
import previewStyles from './preview.scss';
import './public-preview.scss';
import PreviewStore from './stores/PreviewStore';
import PreviewLinkPopover from './PreviewLinkPopover';
import type {PreviewMode} from './types';
import type {DebouncedFunction} from 'debounce';
import type {Segment} from 'sulu-page-bundle/stores/webspaceStore/types';

type Props = {
    formStore: ResourceFormStore,
    router: Router,
};

const NAVIGATE_MESSAGE_TYPE = 'sulu.preview.navigate';

function findBlockIdPath(data: unknown, targetId: string, path: Array<string> = []): Array<string> | undefined {
    if (Array.isArray(data)) {
        for (const item of data) {
            const result = findBlockIdPath(item, targetId, path);
            if (result) {
                return result;
            }
        }

        return undefined;
    }

    if (data && typeof data === 'object') {
        const {_id} = data as {_id?: unknown};
        const nextPath = typeof _id === 'string' ? path.concat(_id) : path;

        if (_id === targetId) {
            return nextPath;
        }

        for (const key of Object.keys(data)) {
            const result = findBlockIdPath((data as Record<string, unknown>)[key], targetId, nextPath);
            if (result) {
                return result;
            }
        }
    }

    return undefined;
}

function findBlockElement(id: string): HTMLElement | undefined {
    const element = Array.from(document.querySelectorAll('[data-sulu-block-id]'))
        .find((candidate) => candidate.getAttribute('data-sulu-block-id') === id);

    return element instanceof HTMLElement ? element : undefined;
}

// Solid while the smooth scroll runs, then it fades.
function highlightBlockElement(element: HTMLElement) {
    if (typeof element.animate !== 'function') {
        return;
    }

    element.animate(
        [
            {boxShadow: '0 0 0 2px #23a3ec', offset: 0},
            {boxShadow: '0 0 0 2px #23a3ec', offset: 0.4, easing: 'ease-out'},
            {boxShadow: '0 0 0 2px transparent', offset: 1},
        ],
        {duration: 2500}
    );
}

interface PreviewSelf {
    availableDeviceOptions: Array<{label: string, value: string}>,
    iframeRef: HTMLIFrameElement | null | undefined,
    started: boolean,
    selectedDeviceOption: string | number,
    targetGroupsStore: ResourceListStore | null | undefined,
    previewStore: PreviewStore,
    previewWindow: any,
    reloadCounter: number,
    schemaDisposer: () => unknown,
    dataDisposer: () => unknown,
    localeDisposer: () => unknown,
    initialData: Record<string, any> | undefined,
    unmounted: boolean,
    readonly webspaceKey: string,
    readonly webspaceOptions: Array<{label: string, value: string}>,
    readonly segments: Array<Segment>,
    readonly shouldUpdateFormStore: boolean,
    isAutoMode(): boolean,
    createPreviewStore: () => void,
    setStarted: (started: boolean) => void,
    startPreview: () => void,
    initializeFormStoreReactions: () => void,
    updatePreview: DebouncedFunction<(data: Record<string, any>) => void>,
    setContent: (previewContent: string) => void,
    handleMessage: (event: MessageEvent) => void,
    navigateToBlock: (id: string) => void,
    disposeFormStoreReactions(): void,
    getPreviewDocument: () => Document | null | undefined,
    getPreviewWindow: () => any | null | undefined,
    getPreviewScrollPosition: () => number | null | undefined,
    setPreviewScrollPosition: (pos: number) => void,
    setIframe: (iframeRef?: HTMLIFrameElement | null | undefined) => void,
    handleToggleSidebarClick: () => undefined,
    handleDeviceSelectChange: (value: string | number) => void,
    handleDateTimeChange: (value?: Date | null | undefined) => void,
    handleWebspaceChange: (webspace: string) => void,
    handleTargetGroupChange: (targetGroupId: number) => void,
    handleSegmentChange: (segmentKey?: string | null | undefined) => void,
    handleRefreshClick: () => undefined,
    handleStartClick: () => void,
    handlePreviewWindowClick: () => undefined,
}

const Preview = extendable(function Preview(props: Props, self: PreviewSelf) {
    const {router} = props;
    const {previewWebspaceChooser = true} = router.route.options;

    if (self.previewWindow || (self.targetGroupsStore && self.targetGroupsStore.loading)) {
        return null;
    }

    if (!self.started && !self.isAutoMode()) {
        return <button onClick={self.handleStartClick} type="button">Start</button>;
    }

    const containerClass = classNames(
        previewStyles.container,
        {
            [previewStyles[self.selectedDeviceOption]]: self.selectedDeviceOption,
        }
    );

    return (
        <div className={containerClass}>
            {self.previewStore.starting
                ? <div className={previewStyles.loaderContainer}>
                    <Loader />
                </div>
                : <div className={previewStyles.previewContainer}>
                    <div className={previewStyles.iframeContainer}>
                        <iframe
                            className={previewStyles.iframe}
                            key={self.reloadCounter}
                            ref={self.setIframe}
                            src={self.previewStore.renderRoute}
                        />
                    </div>
                </div>
            }
            <Toolbar skin="dark">
                <Toolbar.Controls grow={true}>
                    <Toolbar.Button
                        icon={sidebarStore.size === 'medium' ? 'su-arrow-left' : 'su-arrow-right'}
                        onClick={self.handleToggleSidebarClick}
                    />
                    <Toolbar.Items>
                        <Toolbar.Select
                            icon="su-expand"
                            onChange={self.handleDeviceSelectChange}
                            options={self.availableDeviceOptions}
                            value={self.selectedDeviceOption}
                        />
                        <Toolbar.Popover
                            icon="su-calendar"
                            label={(self.previewStore?.dateTime || new Date()).toLocaleString()}
                        >
                            {() => (
                                <div className={previewStyles.dateTimeForm}>
                                    <Form skin="dark">
                                        <Form.Field
                                            description={translate('sulu_admin.preview_date_time_description')}
                                            label={translate('sulu_admin.preview_date_time')}
                                        >
                                            <DatePicker
                                                onChange={self.handleDateTimeChange}
                                                options={{dateFormat: true, timeFormat: true}}
                                                value={self.previewStore?.dateTime}
                                            />
                                        </Form.Field>
                                    </Form>
                                </div>
                            )}
                        </Toolbar.Popover>
                        {previewWebspaceChooser &&
                            <Toolbar.Select
                                icon="su-webspace"
                                onChange={self.handleWebspaceChange}
                                options={self.webspaceOptions}
                                value={self.previewStore.webspace}
                            />
                        }
                        {!!self.targetGroupsStore &&
                            <Toolbar.Select
                                icon="su-user"
                                loading={self.targetGroupsStore.loading}
                                onChange={self.handleTargetGroupChange}
                                options={
                                    [
                                        {label: translate('sulu_audience_targeting.no_target_group'), value: -1},
                                        ...(self.targetGroupsStore
                                            ? self.targetGroupsStore.data.map((targetGroup) => ({
                                                label: targetGroup.title,
                                                value: targetGroup.id,
                                            }))
                                            : []
                                        ),
                                    ]
                                }
                                value={self.previewStore && self.previewStore.targetGroup}
                            />
                        }
                        {self.segments.length > 0 &&
                            <Toolbar.Select
                                icon="su-focus"
                                onChange={self.handleSegmentChange}
                                options={
                                    self.segments.map(({title, key}) => ({
                                        label: title,
                                        value: key,
                                    }))
                                }
                                value={self.previewStore && self.previewStore.segment}
                            />
                        }
                        <Toolbar.Button
                            icon="su-sync"
                            onClick={self.handleRefreshClick}
                        >
                            {translate('sulu_preview.reload')}
                        </Toolbar.Button>
                        <Toolbar.Popover
                            icon="su-share"
                            label={translate('sulu_preview.preview_link')}
                        >
                            {() => (
                                <PreviewLinkPopover
                                    previewStore={self.previewStore}
                                />
                            )}
                        </Toolbar.Popover>
                        <Toolbar.Button
                            icon="su-link"
                            onClick={self.handlePreviewWindowClick}
                        >
                            {translate('sulu_preview.open_in_window')}
                        </Toolbar.Button>
                    </Toolbar.Items>
                </Toolbar.Controls>
            </Toolbar>
        </div>
    );
}, {
    setup(self) {
        self.availableDeviceOptions = [
            {label: translate('sulu_preview.auto'), value: 'auto'},
            {label: translate('sulu_preview.desktop'), value: 'desktop'},
            {label: translate('sulu_preview.tablet'), value: 'tablet'},
            {label: translate('sulu_preview.smartphone'), value: 'smartphone'},
        ];

        self.selectedDeviceOption = self.availableDeviceOptions[0].value;

        self.createPreviewStore = action(() => {
            const {
                formStore: {
                    resourceKey,
                    id,
                    locale,
                },
                router: {
                    route: {
                        options: {
                            previewResourceKey = null,
                        },
                    },
                },
            } = self.props;

            self.previewStore = new PreviewStore(
                previewResourceKey || resourceKey,
                id,
                locale,
                self.webspaceKey,
                self.segments.find((segment) => segment.default === true)?.key
            );
        });

        self.setStarted = action((started: boolean) => {
            self.started = started;
        });

        self.startPreview = () => {
            const {previewStore} = self;

            const {
                formStore,
            } = self.props;

            previewStore.start();

            // Snapshot the loaded server data (what the iframe renders) to detect a real change below.
            when(
                () => !formStore.loading,
                () => {
                    self.initialData = toJS(formStore.data);
                }
            );

            when(
                () => !formStore.loading
                    && !previewStore.starting
                    && self.iframeRef !== null
                    && (!self.targetGroupsStore || !self.targetGroupsStore.loading),
                self.initializeFormStoreReactions
            );

            self.setStarted(true);
        };

        self.initializeFormStoreReactions = (): void => {
            const {previewStore} = self;

            const {
                formStore,
            } = self.props;

            self.localeDisposer = reaction(
                () => formStore.locale?.get(),
                (locale) => {
                    // Update webspace to one that supports the new locale
                    self.previewStore.setWebspace(self.webspaceKey);
                    self.previewStore.restart(locale);
                }
            );

            if (previewStore.resourceKey !== formStore.resourceKey) {
                return;
            }

            let firstRun = true;

            self.dataDisposer = reaction(
                () => toJS(formStore.data),
                (data) => {
                    const wasFirstRun = firstRun;
                    firstRun = false;

                    if (self.iframeRef === null && !self.previewWindow) {
                        return;
                    }

                    // Skip the first push when unchanged; the iframe already renders this server data.
                    if (wasFirstRun && self.initialData && equals(data, self.initialData)) {
                        return;
                    }

                    self.updatePreview(data);
                },
                {fireImmediately: true}
            );

            self.schemaDisposer = reaction(
                () => toJS(formStore.schema),
                () => {
                    if (formStore.type) {
                        previewStore.updateContext(toJS(formStore.type), toJS(formStore.data)).then(self.setContent);
                    }
                }
            );
        };

        self.updatePreview = debounce((data: Record<string, any>) => {
            if (self.shouldUpdateFormStore && !!self.previewStore.token) {
                const {previewStore} = self;
                previewStore.update(data).then(self.setContent);
            }
        }, Preview.debounceDelay);

        self.handleMessage = (event: MessageEvent) => {
            if (event.source !== self.getPreviewWindow()) {
                return;
            }

            // event.source survives cross-origin navigation of the preview window, so also check origin.
            if (event.origin !== window.location.origin) {
                return;
            }

            const {data} = event;
            if (!data || typeof data !== 'object') {
                return;
            }

            if (data.type === NAVIGATE_MESSAGE_TYPE && typeof data.id === 'string') {
                self.navigateToBlock(data.id);
            }
        };

        self.navigateToBlock = (id: string) => {
            const {formStore} = self.props;
            const idPath = findBlockIdPath(toJS(formStore.data), id);
            if (!idPath) {
                return;
            }

            const maxMountAttempts = 30; // ~0.5s at 60fps, generous for a React re-render to commit

            // idPath ends with the target block itself, so each entry (incl. the target) is clicked open.
            const expandNext = (index: number, mountAttempt: number = 0) => {
                // Stop if unmounted: a pending rAF callback must not keep clicking the left-behind form.
                if (self.unmounted) {
                    return;
                }

                if (index >= idPath.length) {
                    const target = findBlockElement(idPath[idPath.length - 1]);
                    if (target) {
                        target.scrollIntoView({behavior: 'smooth', block: 'center'});
                        highlightBlockElement(target);
                    }

                    return;
                }

                const element = findBlockElement(idPath[index]);
                if (!element) {
                    if (mountAttempt >= maxMountAttempts) {
                        // A parent's nested content never mounted (stale/removed block) - give up.
                        return;
                    }

                    requestAnimationFrame(() => expandNext(index, mountAttempt + 1));
                    return;
                }

                element.click();
                requestAnimationFrame(() => expandNext(index + 1));
            };

            expandNext(0);
        };

        self.setContent = (previewContent: string) => {
            const previewDocument = self.getPreviewDocument();
            if (!previewDocument) {
                return;
            }

            const preservedScrollPosition = self.getPreviewScrollPosition();
            previewDocument.open(); // This will lose in Firefox the and safari previewDocument.location
            previewDocument.write(previewContent);
            previewDocument.close();

            if (preservedScrollPosition) {
                setTimeout(() => self.setPreviewScrollPosition(preservedScrollPosition), 0);
            }
        };

        self.getPreviewDocument = (): Document | null | undefined => {
            if (self.previewWindow) {
                return self.previewWindow.document;
            }

            if (!(self.iframeRef instanceof HTMLIFrameElement)) {
                return;
            }

            return self.iframeRef.contentDocument;
        };

        self.getPreviewWindow = (): any | null | undefined => {
            if (self.previewWindow) {
                return self.previewWindow;
            }

            if (!(self.iframeRef instanceof HTMLIFrameElement)) {
                return;
            }

            return self.iframeRef.contentWindow;
        };

        self.getPreviewScrollPosition = (): number | null | undefined => {
            const previewWindow = self.getPreviewWindow();
            if (previewWindow) {
                return previewWindow.document?.documentElement?.scrollTop
                    || previewWindow.pageYOffset
                    || previewWindow.document?.body?.scrollTop;
            }
        };

        self.setPreviewScrollPosition = (pos: number) => {
            const previewWindow = self.getPreviewWindow();
            if (previewWindow) {
                previewWindow.scrollTo({top: pos});
            }
        };

        self.setIframe = action((iframeRef?: HTMLIFrameElement | null | undefined) => {
            self.iframeRef = iframeRef;
        });

        self.handleToggleSidebarClick = () => {
            if (sidebarStore.size === 'medium') {
                sidebarStore.setSize('large');
            } else {
                sidebarStore.setSize('medium');
            }
        };

        self.handleDeviceSelectChange = action((value: string | number) => {
            self.selectedDeviceOption = value;
        });

        self.handleDateTimeChange = debounce((value?: Date | null | undefined) => {
            const {formStore} = self.props;

            self.previewStore.setDateTime(value || new Date());
            self.updatePreview(toJS(formStore.data));
        }, Preview.debounceDelay);

        self.handleWebspaceChange = action((webspace: string) => {
            const {formStore} = self.props;

            self.previewStore.setWebspace(webspace);
            self.updatePreview(toJS(formStore.data));
        });

        self.handleTargetGroupChange = (targetGroupId: number) => {
            const {formStore} = self.props;

            self.previewStore.setTargetGroup(targetGroupId);
            self.updatePreview(toJS(formStore.data));
        };

        self.handleSegmentChange = (segmentKey?: string | null | undefined) => {
            const {formStore} = self.props;

            self.previewStore.setSegment(segmentKey);
            self.updatePreview(toJS(formStore.data));
        };

        self.handleRefreshClick = action(() => {
            // We can not reload the iframe here as safari and firefox
            // resets the location.href to another url on previewDocument.open
            // so instead of this we rerender the whole iframe.
            ++self.reloadCounter;
        });

        self.handleStartClick = () => {
            self.startPreview();
        };

        self.handlePreviewWindowClick = action(() => {
            self.previewWindow = window.open(self.previewStore.renderRoute);
            self.previewWindow.addEventListener('beforeunload', action(() => {
                self.previewWindow = undefined;
            }));
        });

        if (Preview.audienceTargeting) {
            self.targetGroupsStore = new ResourceListStore('target_groups');
        }

        self.createPreviewStore();
        if (self.isAutoMode()) {
            self.startPreview();
        }
    },
    methods: {
        unmounted: false,

        componentDidMount() {
            window.addEventListener('message', this.handleMessage);
        },

        componentDidUpdate(prevProps: Props) {
            const {
                formStore,
            } = this.props;

            if (this.props.formStore !== prevProps.formStore) {
                this.disposeFormStoreReactions();
                this.updatePreview(toJS(formStore.data));

                this.initializeFormStoreReactions();
            }
        },

        started: false,

        reloadCounter: 0,

        isAutoMode() {
            return Preview.mode === 'auto';
        },

        get webspaceKey(): string {
            const {
                formStore: {
                    data,
                },
                router: {
                    attributes: {
                        webspace,
                    },
                },
            } = this.props;

            if (webspace !== undefined && typeof webspace !== 'string') {
                throw new Error('The "webspace" router attribute must be a string if set!');
            }

            // Priority: router attribute > article mainWebspace > first available webspace
            const mainWebspace = data?.mainWebspace;
            if (webspace) {
                return webspace;
            }

            // Use mainWebspace if it's valid and supports the current locale
            if (mainWebspace && this.webspaceOptions.some((option) => option.value === mainWebspace)) {
                return mainWebspace;
            }

            return this.webspaceOptions[0]?.value;
        },

        get webspaceOptions(): Array<{label: string, value: string}> {
            const {formStore: {locale}} = this.props;
            const currentLocale = locale?.get();

            const supportsLocale = (localizations) => localizations.some(
                (localization) => localization.locale === currentLocale
                    || (localization.children && supportsLocale(localization.children))
            );

            return webspaceStore.grantedWebspaces
                .filter((webspace) => {
                    // Filter webspaces that support the current locale
                    if (!currentLocale || !webspace.localizations) {
                        return true;
                    }
                    // Localizations are a nested tree (e.g. "de" -> "de_ch"), so the
                    // check needs to recurse into the child localizations.
                    return supportsLocale(webspace.localizations);
                })
                .map((webspace) => ({
                    label: webspace.name,
                    value: webspace.key,
                }));
        },

        get segments(): Array<Segment> {
            if (!this.webspaceKey) {
                return [];
            }

            return webspaceStore.getWebspace(this.webspaceKey).segments;
        },

        get shouldUpdateFormStore(): boolean {
            return this.props.formStore.resourceKey === this.previewStore.resourceKey;
        },

        componentWillUnmount() {
            this.unmounted = true;
            window.removeEventListener('message', this.handleMessage);

            this.disposeFormStoreReactions();

            if (!this.started) {
                return;
            }

            this.updatePreview.clear();
            this.previewStore.stop();
        },

        disposeFormStoreReactions() {
            if (this.schemaDisposer) {
                this.schemaDisposer();
            }

            if (this.dataDisposer) {
                this.dataDisposer();
            }

            if (this.localeDisposer) {
                this.localeDisposer();
            }
        },
    },
    statics: {
        debounceDelay: 250 as number,
        mode: 'auto' as PreviewMode,
        audienceTargeting: false as boolean,
    },
});

decorate(Preview, {
    iframeRef: observable,
    started: observable,
    selectedDeviceOption: observable,
    targetGroupsStore: observable,
    previewStore: observable,
    previewWindow: observable,
    reloadCounter: observable,
    webspaceKey: computed,
    webspaceOptions: computed,
    segments: computed,
    shouldUpdateFormStore: computed,
    handleDateTimeChange: action,
});

export default Preview;
