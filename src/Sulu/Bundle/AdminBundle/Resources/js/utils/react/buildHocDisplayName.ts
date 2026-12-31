type NamedComponent = {displayName?: string, name?: string} | string;

function getComponentName(Component: NamedComponent): string {
    if (typeof Component === 'string') {
        return Component;
    }

    if (typeof Component.displayName === 'string') {
        return Component.displayName;
    }

    if (typeof Component.name === 'string') {
        return Component.name;
    }

    return '';
}

export default function buildHocDisplayName(hocName: string, Component: NamedComponent): string {
    return `${hocName}(${getComponentName(Component)})`;
}
