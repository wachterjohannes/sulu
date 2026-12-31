import {AbstractListItemAction} from 'sulu-admin-bundle/views';
import type {ItemActionConfig} from 'sulu-admin-bundle/containers/List/types';

/**
 * @experimental
 */
export default class ShowVersionItemAction extends AbstractListItemAction {
    handleShowClick = (url: string) => {
        window.open(url + '&inline=1');
    };

    getItemActionConfig(item?: Record<string, any> | null | undefined): ItemActionConfig {
        const url = item?.adminUrl || item?.url;

        return {
            icon: 'su-eye',
            onClick: url ? () => this.handleShowClick(url) : undefined,
            disabled: !url,
        };
    }
}
