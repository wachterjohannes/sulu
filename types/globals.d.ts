declare module '*.scss' {
    const styles: Record<string, string>;
    export default styles;
}

declare module '*.svg' {
    const content: string;
    export default content;
}

declare module 'fos-jsrouting/router' {
    const router: {
        generate: (route: string, params?: Record<string, any>, absolute?: boolean) => string,
        setRoutingData: (data: Record<string, any>) => void,
    };
    export default router;
}

declare const SULU_ADMIN_BUILD_VERSION: string;

type Class<T> = abstract new (...args: any[]) => T;

interface Window {
    [key: string]: any,
}
