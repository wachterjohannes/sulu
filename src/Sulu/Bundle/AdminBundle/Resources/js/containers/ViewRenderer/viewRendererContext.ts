import {createContext} from 'react';

export type ViewRendererContextValue = {
    sidebarAvailable: boolean,
    toolbarStoreKey: string | null | undefined,
};

export default createContext<ViewRendererContextValue>({sidebarAvailable: true, toolbarStoreKey: undefined});
