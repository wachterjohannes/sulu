import {assertType, getOption} from '../../../services/optionValidator';
import AbstractListItemAction from './AbstractListItemAction';
import type {ItemActionConfig} from '../../../containers/List/types';

export default class DetailLinkItemAction extends AbstractListItemAction {
    handleClick = (resourceKey: string, resourceId: string, viewAttributes: Record<string, any> = {}) => {
        const attributes = Object.assign({id: resourceId, ...viewAttributes}, viewAttributes);

        this.router.navigateToResourceView('detail', resourceKey, attributes);
    };

    getItemActionConfig(item?: Record<string, any> | null | undefined): ItemActionConfig {
        const icon = getOption(this.options, 'icon', 'string') ?? 'su-eye';
        const resourceKeyProperty = getOption(this.options, 'resource_key_property', 'string') ?? 'resourceKey';
        const resourceIdProperty = getOption(this.options, 'resource_id_property', 'string') ?? 'resourceId';
        const resourceViewAttributesProperty = getOption(
            this.options,
            'resource_view_attributes_property',
            'string'
        ) ?? 'resourceViewAttributes';

        const resourceKey = item ? item[resourceKeyProperty] : null;
        const resourceId = item ? item[resourceIdProperty] : null;
        const resourceViewAttributes = item && item[resourceViewAttributesProperty]
            ? item[resourceViewAttributesProperty]
            : {};

        const describe = (property: string, option: string) => (
            'value of the "' + property + '" property given via "' + option + '"'
        );

        if (resourceKey) {
            assertType(describe(resourceKeyProperty, 'resource_key_property'), resourceKey, 'string');
        }

        if (resourceId && typeof resourceId !== 'number') {
            assertType(describe(resourceIdProperty, 'resource_id_property'), resourceId, 'string');
        }

        assertType(
            describe(resourceViewAttributesProperty, 'resource_view_attributes_property'),
            resourceViewAttributes,
            'object'
        );

        return {
            icon,
            onClick: (resourceKey && resourceId) ? () => this.handleClick(
                resourceKey,
                resourceId.toString(),
                resourceViewAttributes
            ) : null,
            disabled: !(resourceKey && resourceId && this.router.hasResourceView('detail', resourceKey)),
        };
    }
}
