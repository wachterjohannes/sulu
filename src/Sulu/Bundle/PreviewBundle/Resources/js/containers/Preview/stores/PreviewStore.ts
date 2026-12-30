import {action, computed, observable, toJS} from 'mobx';
import {Requester} from 'sulu-admin-bundle/services';
import {buildQueryString, transformDateForUrl} from 'sulu-admin-bundle/utils';
import type {IObservableValue} from 'mobx';
import type {PreviewRouteName} from './../types';

const generateRoute = (name: PreviewRouteName, options: Record<string, any>): string => {
    return PreviewStore.endpoints[name] + buildQueryString(options);
};

export default class PreviewStore {
    static endpoints: {[key: PreviewRouteName]: string} = {};

    resourceKey: string;
    id: string | null | undefined | number;
    @observable locale: string | null | undefined;
    @observable webspace: string;
    @observable segment: string | null | undefined;
    @observable targetGroup: number = -1;
    @observable dateTime: Date | null | undefined = undefined;

    @observable token: string | null | undefined;

    constructor(
        resourceKey: string,
        id: string | null | undefined | number,
        locale: IObservableValue<string> | null | undefined,
        webspace: string,
        segment?: string | null | undefined
    ) {
        // keep backwards compatibility to previous versions where locale was passed as string
        if (typeof locale !== 'string') {
            locale = toJS(locale);
        }
        this.resourceKey = resourceKey;
        this.id = id;
        this.locale = locale;
        this.webspace = webspace;
        this.segment = segment;
    }

    @computed get starting() {
        return !this.token;
    }

    @computed get renderRoute() {
        return generateRoute('render', {
            webspaceKey: this.webspace,
            segmentKey: this.segment,
            provider: this.resourceKey,
            id: this.id,
            locale: this.locale,
            token: this.token,
            targetGroupId: this.targetGroup,
            dateTime: this.dateTime && transformDateForUrl(this.dateTime),
        });
    }

    @action setToken = (token?: string | null | undefined) => {
        this.token = token;
    };

    @action setWebspace = (webspace: string) => {
        this.webspace = webspace;
    };

    @action setTargetGroup = (targetGroup: number) => {
        this.targetGroup = targetGroup;
    };

    @action setSegment = (segment?: string | null | undefined) => {
        this.segment = segment;
    };

    @action setDateTime = (dateTime?: Date | null | undefined) => {
        this.dateTime = dateTime;
    };

    start(): Promise<any> {
        const route = generateRoute('start', {
            provider: this.resourceKey,
            id: this.id,
            locale: this.locale,
        });

        return Requester.post(route).then((response) => {
            this.setToken(response.token);
        });
    }

    @action restart(locale?: string | null | undefined): Promise<string> {
        return this.stop().then(
            () => {
                if (locale) {
                    this.locale = locale;
                }

                return this.start();
            });
    }

    update(data: Record<string, any>): Promise<string> {
        const route = generateRoute('update', {
            locale: this.locale,
            webspaceKey: this.webspace,
            segmentKey: this.segment,
            token: this.token,
            provider: this.resourceKey,
            id: this.id,
            targetGroupId: this.targetGroup,
            dateTime: this.dateTime && transformDateForUrl(this.dateTime),
        });

        return Requester.post(route, {data}).then((response) => {
            return response.content;
        });
    }

    updateContext(type: string, data: Record<string, any>): Promise<string> {
        const route = generateRoute('update-context', {
            webspaceKey: this.webspace,
            segmentKey: this.segment,
            token: this.token,
            locale: this.locale,
            provider: this.resourceKey,
            id: this.id,
            targetGroupId: this.targetGroup,
            dateTime: this.dateTime && transformDateForUrl(this.dateTime),
        });

        return Requester.post(route, {data, context: {template: type}}).then((response) => {
            return response.content;
        });
    }

    stop(): Promise<any> {
        const route = generateRoute('stop', {token: this.token});

        return Requester.post(route).then(() => this.setToken(null));
    }
}
