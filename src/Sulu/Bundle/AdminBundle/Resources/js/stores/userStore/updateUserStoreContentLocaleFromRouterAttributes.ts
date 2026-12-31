import userStore from './userStore';
import type {UpdateRouteHook} from '../../services/Router/types';

const updateUserStoreContentLocaleFromRouterAttributes: UpdateRouteHook = function(newRoute, newAttributes) {
    if (!newRoute || !newAttributes) {
        return true;
    }

    // do nothing when the route does not require a locale
    if (!newRoute.availableAttributes.includes('locale')) {
        return true;
    }

    if (newAttributes.locale) {
        const attribute = newAttributes.locale as string | {get?: () => unknown};
        const locale = typeof attribute === 'object' && typeof attribute.get === 'function'
            ? attribute.get()
            : attribute;

        if (typeof locale !== 'string') {
            throw new Error('The "locale" router attribute must be a string if given!');
        }

        userStore.updateContentLocale(locale);
    }

    return true;
};

export default updateUserStoreContentLocaleFromRouterAttributes;
