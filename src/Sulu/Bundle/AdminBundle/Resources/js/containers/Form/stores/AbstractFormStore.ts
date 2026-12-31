import {action, computed, isArrayLike, observable, set, toJS} from 'mobx';
import jsonpointer from 'json-pointer';
import log from 'loglevel';
import type {IObservableValue} from 'mobx';
import type {Schema, SchemaEntry} from '../types';
import type {JsonSchemaValidator} from '../../../utils/JsonSchema';

type PathWithPriority = {
    path: string,
    priority: number,
};

export const SECTION_TYPE = 'section';

function deepMerge(base: Record<string, any>, override: Record<string, any>): Record<string, any> {
    const result = {...base};
    for (const key of Object.keys(override)) {
        const overrideVal = override[key];
        const baseVal = result[key];

        if (
            overrideVal !== null
            && typeof overrideVal === 'object'
            && !Array.isArray(overrideVal)
            && baseVal !== null
            && typeof baseVal === 'object'
            && !Array.isArray(baseVal)
        ) {
            result[key] = deepMerge(baseVal, overrideVal);
        } else {
            result[key] = overrideVal;
        }
    }
    return result;
}

// json-pointer creates an array when the next segment is numeric; the schema always expects an object
function setNestedProperty(data: Record<string, any>, key: string, value?: unknown) {
    const tokens = key.split('/');
    let current = data;

    for (let i = 0; i < tokens.length - 1; i++) {
        const token = tokens[i];

        if (token === '__proto__' || token === 'constructor' || token === 'prototype') {
            return;
        }

        if (typeof current[token] !== 'object' || current[token] === null) {
            current[token] = {};
        }

        current = current[token];
    }

    current[tokens[tokens.length - 1]] = value;
}

function addSchemaProperties(data: Record<string, any>, key: string, schema: Schema) {
    const type = schema[key].type;

    if (type !== SECTION_TYPE) {
        setNestedProperty(data, key, undefined);
    }

    const items = schema[key].items;

    if (type === SECTION_TYPE && items) {
        Object.keys(items)
            .reduce((object, childKey) => addSchemaProperties(data, childKey, items), data);
    }

    return data;
}

function sortObjectByPriority(a: PathWithPriority, b: PathWithPriority) {
    if (a.priority > b.priority) {
        return -1;
    }

    if (a.priority < b.priority) {
        return 1;
    }

    return 0;
}

function collectTagPathsWithPriority(
    tagName: string,
    data: Record<string, any>,
    schema: Schema,
    parentPath: Array<string | number> = ['']
): Array<PathWithPriority> {
    const pathsWithPriority: Array<PathWithPriority> = [];
    for (const key in schema) {
        const {items, tags, type, types} = schema[key];

        if (type === SECTION_TYPE && items) {
            pathsWithPriority.push(...collectTagPathsWithPriority(tagName, data, items, parentPath));
            continue;
        }

        if (types
            && Object.keys(types).length > 0
            && data[key]
            && (isArrayLike(data[key]))
        ) {
            for (const childKey of data[key].keys()) {
                const childData = data[key][childKey];

                if (childData.type in types) {
                    pathsWithPriority.push(
                        ...collectTagPathsWithPriority(
                            tagName,
                            childData,
                            types[childData.type].form,
                            parentPath.concat([key, childKey])
                        )
                    );
                }
            }
            continue;
        }

        if (tags) {
            const filteredTags = tags.filter((tag) => tag.name === tagName);
            if (filteredTags.length === 0) {
                continue;
            }

            pathsWithPriority.push({
                path: parentPath.concat([key]).join('/'),
                priority: Math.max(...filteredTags.map((tag) => tag.priority || 0)),
            });
            continue;
        }
    }

    return pathsWithPriority.sort(sortObjectByPriority);
}

function collectTagPaths(
    tagName: string,
    data: Record<string, any>,
    schema: Schema,
    parentPath: Array<string | number> = ['']
) {
    return collectTagPathsWithPriority(tagName, data, schema, parentPath)
        .map((pathWithPriority) => pathWithPriority.path);
}

// The stores decide on their own how they provide these properties, e.g. as observables or as computed values
interface AbstractFormStore {
    data: {[key: string]: any},
    loading: boolean,
    locale: IObservableValue<string> | null | undefined,
    metadataOptions: {[key: string]: any} | null | undefined,
    options: {[key: string]: any},
}

class AbstractFormStore
{
    @observable schema: Schema;
    modifiedFields: Array<string> = [];
    @observable errors: Record<string, any> = {};
    validator: JsonSchemaValidator | null | undefined;
    pathsByTag: {[tagName: string]: Array<string>} = {};

    get forbidden(): boolean {
        return false;
    }

    get notFound(): boolean {
        return false;
    }

    get unexpectedError(): boolean {
        return false;
    }

    isFieldModified(dataPath: string): boolean {
        return this.modifiedFields.includes(dataPath);
    }

    finishField(dataPath: string) {
        if (!this.modifiedFields.includes(dataPath)) {
            this.modifiedFields.push(dataPath);
        }
    }

    @action validate() {
        const {validator} = this;
        const errors = {};

        if (validator && !validator(toJS(this.data))) {
            for (const error of validator.errors || []) {
                switch (error.keyword) {
                    case 'type':
                    case 'if':
                    case 'then':
                    case 'else':
                    case 'oneOf':
                    case 'anyOf':
                    case 'allOf':
                        // these errors are not shown in the leaf field, e.g. in blocks and similar constructs
                        // these errors also have child errors, which will be shown on the correct leaf field
                        break;
                    case 'required':
                        jsonpointer.set(
                            errors,
                            error.instancePath + '/' + error.params.missingProperty,
                            {keyword: error.keyword, parameters: error.params}
                        );
                        break;
                    case 'not':
                        // the failing subschema is kept so that the field can tell different "not" constraints apart
                        jsonpointer.set(
                            errors,
                            error.instancePath,
                            {keyword: error.keyword, parameters: error.params, schema: error.schema}
                        );
                        break;
                    default:
                        jsonpointer.set(
                            errors,
                            error.instancePath,
                            {keyword: error.keyword, parameters: error.params}
                        );
                }
            }
        }

        this.errors = errors;

        if (this.hasErrors) {
            log.info('Form validation detected the following errors: ', toJS(this.errors));
            return false;
        }

        return true;
    }

    @computed get hasErrors() {
        return Object.keys(this.errors).length > 0;
    }

    getValueByPath = (dataPath: string): unknown => {
        return jsonpointer.has(this.data, dataPath) ? jsonpointer.get(this.data, dataPath) : undefined;
    };

    getValuesByTag(tagName: string): Array<unknown> {
        return this.getPathsByTag(tagName).map(this.getValueByPath);
    }

    getPathsByTag(tagName: string) {
        const {data, schema} = this;
        if (!(tagName in this.pathsByTag)) {
            this.pathsByTag[tagName] = collectTagPaths(tagName, data, schema);
        }

        return this.pathsByTag[tagName];
    }

    getSchemaEntryByPath(schemaPath: string): SchemaEntry | null | undefined {
        return jsonpointer.get(this.schema, schemaPath);
    }

    @action addMissingSchemaProperties() {
        const schemaFields = Object.keys(this.schema)
            .reduce((data, key) => addSchemaProperties(data, key, this.schema), {});
        set(this.data, deepMerge(schemaFields, this.data));
    }

    destroy() {}
}

export default AbstractFormStore;
