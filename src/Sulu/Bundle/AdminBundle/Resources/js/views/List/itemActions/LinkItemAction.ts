import {assertType, getOption, getRequiredOption} from '../../../services/optionValidator';
import AbstractListItemAction from './AbstractListItemAction';
import type {ItemActionConfig} from '../../../containers/List/types';

export default class LinkItemAction extends AbstractListItemAction {
    handleDownloadClick = (linkUrl: string) => {
        window.location.assign(linkUrl);
    };

    getItemActionConfig(item?: Record<string, any> | null | undefined): ItemActionConfig {
        const icon = getOption(this.options, 'icon', 'string') ?? 'su-link';
        const linkProperty = getRequiredOption(this.options, 'link_property', 'string');
        const linkValue = item ? item[linkProperty] : null;

        if (linkValue) {
            assertType('value of the "' + linkProperty + '" property given via "link_property"', linkValue, 'string');
        }

        return {
            icon,
            onClick: linkValue ? () => this.handleDownloadClick(linkValue) : null,
            disabled: !linkValue,
        };
    }
}
