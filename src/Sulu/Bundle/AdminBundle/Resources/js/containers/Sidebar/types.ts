export type Size = 'small' | 'medium' | 'large';

export type SidebarConfig = {
    defaultSize?: Size,
    props?: Record<string, any>,
    sizes?: Array<Size>,
    view: string,
};
