import {observable, toJS} from 'mobx';
import equals from 'fast-deep-equal';
import jsonpointer from 'json-pointer';
import {getRequiredOption} from '../../../services/optionValidator';
import userStore from '../../../stores/userStore';
import {getSchemaOption} from './schemaOptions';
import type Router from '../../../services/Router';
import type FormInspector from '../FormInspector';
import type {FieldTypeProps, SchemaOption, SchemaOptions} from '../types';
import type {IObservableValue} from 'mobx';

interface SelectionField {
    buildRequestOptions(
        requestParameters: Array<SchemaOption>,
        resourceStorePropertiesToRequest: Array<SchemaOption>,
        formInspector: FormInspector
    ): Record<string, unknown>,
    props: FieldTypeProps<any>,
    requestOptions: {[key: string]: unknown},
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

export function navigateToItem(
    router: Router | null | undefined,
    viewName: string,
    resultToView: {[key: string]: string},
    item?: Record<string, any> | null | undefined
) {
    router?.navigate(
        viewName,
        Object.keys(resultToView).reduce<Record<string, unknown>>((parameters, resultPath) => {
            parameters[resultToView[resultPath]] = jsonpointer.get(item as Record<string, any>, '/' + resultPath);

            return parameters;
        }, {})
    );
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

function getPropertyPath({name, value}: SchemaOption) {
    return '/' + (typeof value === 'string' ? value : name);
}

/**
 * Sets the "requestOptions" of the field and updates them if one of the requested properties of the form changes.
 */
export function initializeRequestOptions(field: SelectionField) {
    const {formInspector, schemaOptions} = field.props;
    const requestParameters = getSchemaOption(schemaOptions, 'request_parameters', 'array') || [];
    const propertiesToRequest = getSchemaOption(schemaOptions, 'resource_store_properties_to_request', 'array') || [];

    field.requestOptions = field.buildRequestOptions(requestParameters, propertiesToRequest, formInspector);

    formInspector.addFinishFieldHandler((dataPath) => {
        if (propertiesToRequest.some((property) => getPropertyPath(property) === dataPath)) {
            const requestOptions = field.buildRequestOptions(requestParameters, propertiesToRequest, formInspector);

            if (!equals(field.requestOptions, requestOptions)) {
                field.requestOptions = requestOptions;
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
