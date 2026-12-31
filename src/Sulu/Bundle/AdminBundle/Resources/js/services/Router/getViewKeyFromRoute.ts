import Route from './Route';
import type {AttributeMap} from './types';

export default function getViewKeyFromRoute(
    route?: Route | null | undefined,
    attributes?: AttributeMap | null | undefined
) {
    if (!route) {
        return null;
    }

    const rerenderAttributeValues: Array<unknown> = [];

    if (route.rerenderAttributes) {
        route.rerenderAttributes.forEach((rerenderAttribute) => {
            if (attributes && attributes.hasOwnProperty(rerenderAttribute)) {
                rerenderAttributeValues.push(attributes[rerenderAttribute]);
            }
        });
    }

    return route.name + (rerenderAttributeValues.length > 0 ? '-' + rerenderAttributeValues.join('__') : '');
}
