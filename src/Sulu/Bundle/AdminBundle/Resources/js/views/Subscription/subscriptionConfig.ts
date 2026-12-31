export type SubscriptionConfig = {
    contactEmail: string | null | undefined,
    route: string,
};

let subscriptionConfig: SubscriptionConfig | null | undefined;

export function setSubscriptionConfig(config?: SubscriptionConfig | null | undefined) {
    subscriptionConfig = config;
}

export function getSubscriptionConfig(): SubscriptionConfig | null | undefined {
    return subscriptionConfig;
}
