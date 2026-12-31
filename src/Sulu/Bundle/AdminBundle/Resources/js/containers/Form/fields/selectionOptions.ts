import {observable, toJS} from 'mobx';
import equals from 'fast-deep-equal';
import {getRequiredOption} from '../../../services/optionValidator';
import userStore from '../../../stores/userStore';
import resolveItemView from '../../../utils/resolveItemView';
import {getSchemaOption} from './schemaOptions';
import type FormInspector from '../FormInspector';
import type {FieldTypeProps, SchemaOption, SchemaOptions} from '../types';
import type {IObservableValue} from 'mobx';

interface SelectionField {
    buildRequestOptions(
        requestParameters: Array<SchemaOption>,
        resourceStorePropertiesToRequest: Array<SchemaOption>,
        formInspector: FormInspector
    ): Record<string, unknown>,
    buildItemDisabledConditionData(
        resourceStorePropertiesToItemCondition: Array<SchemaOption>,
        formInspector: FormInspector
    ): Record<string, unknown>,
    itemDisabledConditionData: {[key: string]: unknown},
    props: FieldTypeProps<any>,
    requestOptions: {[key: string]: unknown},
    readonly resultToView: {[key: string]: string},
    readonly resultToViewName: {[key: string]: string} | undefined,
    readonly viewName: string,
}

export function getLocale(formInspector: FormInspector): IObservableValue<string> {
    return formInspector.locale ? formInspector.locale : observable.box(userStore.contentLocale);
}

/**
 * Type of the field, the "type" schema option takes precedence over the default of the field type.
 */
export function getSelectionType({fieldTypeOptions, schemaOptions}: FieldTypeProps<any>): string {
    const defaultType = getRequiredOption(fieldTypeOptions, 'default_type', 'string');

    return getSchemaOption(schemaOptions, 'type', 'string') ?? defaultType;
}

/**
 * Opens the view of the clicked item, does nothing without a router.
 */
export function navigateToItem(
    {props: {router}, resultToView, resultToViewName, viewName}: SelectionField,
    item: Record<string, any>
) {
    if (!router) {
        return;
    }

    const {parameters, view} = resolveItemView(viewName, resultToView, resultToViewName, item);

    // the item can belong to a group the current user has no access to, in which case the
    // resolved view was never registered for them, so navigating to it would throw
    if (router.hasRoute(view)) {
        router.navigate(view, parameters);
    }
}

export function buildRequestOptions(
    requestParameters: Array<SchemaOption>,
    resourceStorePropertiesToRequest: Array<SchemaOption>,
    formInspector: FormInspector
): Record<string, unknown> {
    const requestOptions: Record<string, unknown> = {};

    requestParameters.forEach((parameter) => {
        requestOptions[parameter.name] = parameter.value;
    });

    resourceStorePropertiesToRequest.forEach((property) => {
        requestOptions[property.name] = toJS(formInspector.getValueByPath(getPropertyPath(property)));
    });

    return requestOptions;
}

/**
 * The values are merged into the list item on the top level when "item_disabled_condition" is evaluated.
 * The item wins on a name clash, so a form value can not change what a property of the list row means.
 */
export function buildItemDisabledConditionData(
    resourceStorePropertiesToItemCondition: Array<SchemaOption>,
    formInspector: FormInspector
): Record<string, unknown> {
    return buildRequestOptions([], resourceStorePropertiesToItemCondition, formInspector);
}

function getPropertyPath({name, value}: SchemaOption) {
    return '/' + (typeof value === 'string' ? value : name);
}

/**
 * Sets the "requestOptions" and "itemDisabledConditionData" of the field and updates them if one of the properties of
 * the form they are built from changes.
 */
export function initializeRequestOptions(field: SelectionField) {
    const {formInspector, schemaOptions} = field.props;
    const requestParameters = getSchemaOption(schemaOptions, 'request_parameters', 'array') || [];
    const propertiesToRequest = getSchemaOption(schemaOptions, 'resource_store_properties_to_request', 'array') || [];
    const propertiesToItemCondition = getSchemaOption(
        schemaOptions,
        'resource_store_properties_to_item_condition',
        'array'
    ) || [];

    field.requestOptions = field.buildRequestOptions(requestParameters, propertiesToRequest, formInspector);
    field.itemDisabledConditionData = field.buildItemDisabledConditionData(propertiesToItemCondition, formInspector);

    formInspector.addFinishFieldHandler((dataPath) => {
        if (propertiesToRequest.some((property) => getPropertyPath(property) === dataPath)) {
            const requestOptions = field.buildRequestOptions(requestParameters, propertiesToRequest, formInspector);

            if (!equals(field.requestOptions, requestOptions)) {
                field.requestOptions = requestOptions;
            }
        }

        // the condition is evaluated per row, so a change of this data must not reload the list or the items
        if (propertiesToItemCondition.some((property) => getPropertyPath(property) === dataPath)) {
            const conditionData = field.buildItemDisabledConditionData(propertiesToItemCondition, formInspector);

            if (!equals(field.itemDisabledConditionData, conditionData)) {
                field.itemDisabledConditionData = conditionData;
            }
        }
    });
}

/**
 * Options restricting the entries of a list, which are named in the same way in the configuration and in the request.
 */
export function getListOptions(schemaOptions: SchemaOptions): Record<string, string> {
    const options: Record<string, string> = {};

    for (const name of ['types', 'templateKeys', 'groups']) {
        const value = getSchemaOption(schemaOptions, name, 'string');

        if (value) {
            options[name] = value;
        }
    }

    return options;
}
