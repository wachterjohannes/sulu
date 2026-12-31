import AbstractListItemAction from './AbstractListItemAction';
import type {ItemActionConfig} from '../../../containers/List/types';

export default class LinkItemAction extends AbstractListItemAction {
    handleDownloadClick = (linkUrl: string) => {
        window.location.assign(linkUrl);
    };

    getItemActionConfig(item?: Record<string, any> | null | undefined): ItemActionConfig {
        const {
            icon = 'su-link',
            link_property: linkProperty,
        } = this.options;

        if (typeof icon !== 'string') {
            throw new Error('The "icon" option cannot be null and must contain a string value!');
        }

        if (typeof linkProperty !== 'string') {
            throw new Error('The "link_property" option cannot be null and must contain a string value!');
        }

        const linkValue = item ? item[linkProperty] : null;
        if (linkValue && typeof linkValue !== 'string') {
            throw new Error('The value of the property given via "link_property" must have a string value!');
        }

        return {
            icon,
            onClick: linkValue ? () => this.handleDownloadClick(linkValue) : null,
            disabled: !linkValue,
        };
    }
}
