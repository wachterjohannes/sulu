import React from 'react';
import {extendable} from '../../compat/extendable';
import Icon from '../Icon';
import folderStyles from './folder.scss';
import type {KeyboardEvent} from 'react';

const FOLDER_ICON = 'su-folder';
const FOLDER_PERMISSION_ICON = 'su-folder-permission';

type Props = {
    hasPermissions?: boolean,
    id: string | number,
    info: string,
    onClick?: (id: string | number) => void,
    title: string,
};

interface FolderSelf {
    handleClick: () => void,
    handleKeypress: (event: KeyboardEvent<HTMLElement>) => void,
}

export default extendable(function Folder({hasPermissions, info, title}: Props, self: FolderSelf) {
    return (
        <div
            className={folderStyles.folder}
            onClick={self.handleClick}
            onKeyPress={self.handleKeypress}
            role="button"
            tabIndex={0}
        >
            <div className={folderStyles.iconContainer}>
                <Icon name={hasPermissions ? FOLDER_PERMISSION_ICON : FOLDER_ICON} />
            </div>
            <div className={folderStyles.description}>
                <h5 className={folderStyles.title}>
                    {title}
                </h5>
                <div className={folderStyles.info}>
                    {info}
                </div>
            </div>
        </div>
    );
}, {
    setup(self) {
        self.handleClick = () => self.props.onClick?.(self.props.id);

        self.handleKeypress = (event) => {
            const {id, onClick} = self.props;

            if (onClick && (event.key === 'Enter' || event.key === ' ')) {
                event.stopPropagation();
                onClick(id);
            }
        };
    },
});
