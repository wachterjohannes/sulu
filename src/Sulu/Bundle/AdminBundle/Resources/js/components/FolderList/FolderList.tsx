import React from 'react';
import {extendable} from '../../compat/extendable';
import Folder from './Folder';
import folderListStyles from './folderList.scss';
import type {ComponentProps, ReactElement, ReactNode} from 'react';

type Props = {
    children?: ReactNode,
    onFolderClick?: ((folderId: string | number) => void) | null | undefined,
};

interface FolderListSelf {
    cloneFolders: (originalFolders: ReactNode) => ReactNode,
    handleFolderClick: (folderId: string | number) => void,
}

export default extendable(function FolderList({children}: Props, self: FolderListSelf) {
    return (
        <ul className={folderListStyles.folderList}>
            {self.cloneFolders(children)}
        </ul>
    );
}, {
    setup(self) {
        self.handleFolderClick = (folderId) => self.props.onFolderClick?.(folderId);
    },
    methods: {
        cloneFolders(originalFolders: ReactNode) {
            return React.Children.map(originalFolders as ReactElement<ComponentProps<typeof Folder>>[], (folder) => (
                <li>
                    {React.cloneElement(folder, {onClick: this.handleFolderClick})}
                </li>
            ));
        },
    },
    statics: {Folder},
});
