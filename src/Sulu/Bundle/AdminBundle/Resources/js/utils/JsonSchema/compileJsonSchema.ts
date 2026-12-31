/**
 * A small validator for JSON schema draft 7. It returns the same errors in the same order as
 * "createAjv().compile(schema)", but the forms of the administration do not have to load ajv for it.
 *
 * Differences: the schema itself is not validated against the meta schema, "if" without "then" and "else" and "then"
 * and "else" without "if" are ignored instead of being refused, and "$ref" only finds JSON pointers and exact "$id"s
 * within the same schema. ajv accepts an empty array for "contains" if it validated another array directly before,
 * which is a mistake that is not repeated here.
 */
import equal from 'fast-deep-equal';
import jsonpointer from 'json-pointer';
import {fullFormats} from 'ajv-formats/dist/formats';
import validateEmail from '../Email/validateEmail';

export type JsonSchema = boolean | {[keyword: string]: any};

export type JsonSchemaError = {
    data: unknown,
    instancePath: string,
    keyword: string,
    message: string,
    params: {[key: string]: any},
    parentSchema: JsonSchema,
    propertyName?: string,
    schema: any,
    schemaPath: string,
};

export type JsonSchemaValidator = {
    (data: unknown): boolean,
    errors?: Array<JsonSchemaError> | null,
};

type State = {
    errors: Array<JsonSchemaError>,
    propertyName?: string,
};

type Check = (data: any, path: string, state: State) => void;

type Context = {
    /** Compiles the schema of a keyword, or one of its children */
    compile: (schema: JsonSchema, childKey?: string | number, keyword?: string) => Check,
    /** Adds an error for the current keyword */
    fail: (data: any, path: string, state: State, message: string, params?: {[key: string]: any}) => void,
    resolve: (ref: string) => Check,
    schema: {[keyword: string]: any},
};

type Keyword = (value: any, context: Context, keyword: string) => Check | void;

const getKeys = (object?: {[key: string]: any}) => Object.keys(object || {}).filter((key) => key !== '__proto__');

const types: {[type: string]: (data: any) => boolean} = {
    array: Array.isArray,
    boolean: (data) => typeof data === 'boolean',
    integer: (data) => types.number(data) && !(data % 1),
    null: (data) => data === null,
    number: (data) => typeof data === 'number' && isFinite(data),
    object: (data) => !!data && typeof data === 'object' && !Array.isArray(data),
    string: (data) => typeof data === 'string',
};

const getTypes = ({nullable, type = []}: {[keyword: string]: any}): Array<string> => {
    const result = [].concat(type, nullable && !type.includes('null') ? 'null' as any : []);
    result.forEach((type) => {
        if (!types[type]) {
            throw new Error('type must be JSONType or JSONType[]: ' + result.join(','));
        }
    });

    return result;
};

const formats: {[format: string]: any} = {
    ...fullFormats,
    'idn-email': validateEmail,
};

const getFormat = (name: string) => {
    if (!Object.prototype.hasOwnProperty.call(formats, name)) {
        throw new Error('unknown format "' + name + '" ignored in schema');
    }

    return formats[name];
};

// --- keywords

const comparisons: {[comparison: string]: (a: number, b: number) => boolean} = {
    '<': (a, b) => a < b,
    '<=': (a, b) => a <= b,
    '>': (a, b) => a > b,
    '>=': (a, b) => a >= b,
};

const createRange = (comparison: string): Keyword => (limit, {fail}) => (data, ...rest) => {
    if (!comparisons[comparison](data, limit)) {
        fail(data, ...rest, 'must be ' + comparison + ' ' + limit, {comparison, limit});
    }
};

const createFormatRange = (comparison: string): Keyword => (limit, {fail, schema}, keyword) => {
    const format = getFormat(schema.format);
    if (format === true) {
        return;
    }
    const {compare} = format;
    if (!compare) {
        throw new Error('"' + keyword + '": format "' + schema.format + '" does not define "compare" function');
    }

    return (data, ...rest) => {
        const result = compare(data, limit);
        // values which can not be compared are left to the "format" keyword
        if (result !== undefined && !comparisons[comparison](result, 0)) {
            fail(data, ...rest, 'should be ' + comparison + ' ' + limit, {comparison, limit});
        }
    };
};

const createSize = (isMaximum: boolean, unit: string, getSize: (data: any) => number): Keyword =>
    (limit, {fail}) => (data, ...rest) => {
        const size = getSize(data);
        if (isMaximum ? size > limit : size < limit) {
            fail(
                data,
                ...rest,
                'must NOT have ' + (isMaximum ? 'more' : 'fewer') + ' than ' + limit + ' ' + unit,
                {limit}
            );
        }
    };

const createFormat = (type: string): Keyword => (name, {fail}) => {
    const format = getFormat(name);
    if (format === true || (format.type || 'string') !== type) {
        return;
    }
    const validate = format.validate || format;

    return (data, ...rest) => {
        if (!(typeof validate === 'function' ? validate(data) : validate.test(data))) {
            fail(data, ...rest, 'must match format "' + name + '"', {format: name});
        }
    };
};

const getLength = (value: string) => [...value].length;
const getItemCount = (value: Array<unknown>) => value.length;
const getPropertyCount = (value: Record<string, unknown>) => Object.keys(value).length;

const appendPath = (path: string, key: string | number) => path + '/' + jsonpointer.escape(String(key));

/** Executes a check without keeping its errors. */
const isValid = (check: Check, data: any) => {
    const errors: Array<JsonSchemaError> = [];
    check(data, '', {errors});

    return !errors.length;
};

/** Exactly one check has to pass, it stops as soon as the given number of checks passed. */
const createUnion = (message: string, limit: number): Keyword => (schemas, {compile, fail}) => {
    const checks: Array<Check> = schemas.map((schema: JsonSchema, index: number) => compile(schema, index));

    return (data, path, state) => {
        const {errors} = state;
        const count = errors.length;
        const passingSchemas: Array<number> = [];
        for (let i = 0; i < checks.length && passingSchemas.length < limit; i++) {
            const previousCount = errors.length;
            checks[i](data, path, state);
            previousCount === errors.length && passingSchemas.push(i);
        }

        if (passingSchemas.length === 1) {
            errors.length = count;
        } else {
            fail(
                data,
                path,
                state,
                message,
                limit > 1 ? {passingSchemas: passingSchemas.length ? passingSchemas : null} : undefined
            );
        }
    };
};

const items: Keyword = (value, {compile}) => {
    const checks = Array.isArray(value) ? value.map((schema, index) => compile(schema, index)) : undefined;
    const check = checks ? undefined : compile(value);

    return (data, path, state) => data.forEach((item: any, index: number) => {
        const itemCheck = check || checks![index];
        itemCheck && itemCheck(item, appendPath(path, index), state);
    });
};

// The keywords are executed in this order. The first group is for all types, the other ones only for matching data.
const groups: Array<[string | undefined, {[keyword: string]: Keyword}]> = [
    [undefined, {
        $ref: (ref, {resolve}) => resolve(ref),
        const: (allowedValue, {fail}) => (data, ...rest) => {
            equal(data, allowedValue) || fail(data, ...rest, 'must be equal to constant', {allowedValue});
        },
        enum: (allowedValues, {fail}) => (data, ...rest) => {
            allowedValues.some((value: any) => equal(data, value))
                || fail(data, ...rest, 'must be equal to one of the allowed values', {allowedValues});
        },
        not: (value, {compile, fail}) => {
            const check = compile(value);

            return (data, ...rest) => {
                isValid(check, data) && fail(data, ...rest, 'must NOT be valid');
            };
        },
        anyOf: createUnion('must match a schema in anyOf', 1),
        oneOf: createUnion('must match exactly one schema in oneOf', 2),
        allOf: (schemas, {compile}) => {
            const checks: Array<Check> = schemas.map((schema: JsonSchema, index: number) => compile(schema, index));

            return (...args) => checks.forEach((check) => check(...args));
        },
        if: (value, {compile, fail, schema}) => {
            const check = compile(value);
            const [thenCheck, elseCheck] = ['then', 'else'].map((keyword) =>
                schema[keyword] === undefined ? undefined : compile(schema[keyword], undefined, keyword)
            );

            return (data, path, state) => {
                const isMatching = isValid(check, data);
                const count = state.errors.length;
                const clause = isMatching ? thenCheck : elseCheck;
                clause && clause(data, path, state);
                if (state.errors.length > count) {
                    const failingKeyword = isMatching ? 'then' : 'else';
                    fail(data, path, state, 'must match "' + failingKeyword + '" schema', {failingKeyword});
                }
            };
        },
    }],
    ['number', {
        maximum: createRange('<='),
        minimum: createRange('>='),
        exclusiveMaximum: createRange('<'),
        exclusiveMinimum: createRange('>'),
        multipleOf: (multipleOf, {fail}) => (data, ...rest) => {
            const result = data / multipleOf;
            if (multipleOf === 0 || result !== parseInt(result as any)) {
                fail(data, ...rest, 'must be multiple of ' + multipleOf, {multipleOf});
            }
        },
        format: createFormat('number'),
    }],
    ['string', {
        maxLength: createSize(true, 'characters', getLength),
        minLength: createSize(false, 'characters', getLength),
        pattern: (pattern, {fail}) => {
            const regExp = new RegExp(pattern, 'u');

            return (data, ...rest) => {
                regExp.test(data) || fail(data, ...rest, 'must match pattern "' + pattern + '"', {pattern});
            };
        },
        format: createFormat('string'),
        formatMaximum: createFormatRange('<='),
        formatMinimum: createFormatRange('>='),
        formatExclusiveMaximum: createFormatRange('<'),
        formatExclusiveMinimum: createFormatRange('>'),
    }],
    ['array', {
        maxItems: createSize(true, 'items', getItemCount),
        minItems: createSize(false, 'items', getItemCount),
        additionalItems: (value, {compile, fail, schema}) => {
            if (!Array.isArray(schema.items)) {
                return;
            }
            const limit = schema.items.length;
            const check = compile(value);

            return (data, path, state) => {
                if (value === false) {
                    data.length > limit
                        && fail(data, path, state, 'must NOT have more than ' + limit + ' items', {limit});
                } else {
                    data.slice(limit).forEach(
                        (item: any, index: number) => check(item, appendPath(path, limit + index), state)
                    );
                }
            };
        },
        items,
        contains: (value, {compile, fail}) => {
            const check = compile(value);

            return (data, path, state) => {
                const {errors} = state;
                const count = errors.length;
                const hasMatch = data.some((item: any, index: number) => {
                    const previousCount = errors.length;
                    check(item, appendPath(path, index), state);

                    return errors.length === previousCount;
                });
                if (hasMatch) {
                    errors.length = count;
                } else {
                    fail(data, path, state, 'must contain at least 1 valid item(s)', {minContains: 1});
                }
            };
        },
        uniqueItems: (value, {fail, schema}) => {
            if (!value) {
                return;
            }
            const itemTypes = getTypes(schema.items || {});
            // the comparison starts from the other end if the items are known to be scalar, other items are ignored
            const isScalar = itemTypes.length && !itemTypes.some((type) => type === 'object' || type === 'array');

            return (data, ...rest) => {
                const indices = new Map();
                for (let i = data.length - 1; i >= 0; i--) {
                    let j;
                    if (!isScalar) {
                        j = i - 1;
                        while (j >= 0 && !equal(data[i], data[j])) {
                            j--;
                        }
                    } else if (itemTypes.some((type) => types[type](data[i]))) {
                        j = indices.get(data[i]);
                        indices.set(data[i], i);
                    }

                    if (j >= 0) {
                        fail(
                            data,
                            ...rest,
                            'must NOT have duplicate items (items ## ' + j + ' and ' + i + ' are identical)',
                            {i, j}
                        );

                        return;
                    }
                }
            };
        },
    }],
    ['object', {
        maxProperties: createSize(true, 'properties', getPropertyCount),
        minProperties: createSize(false, 'properties', getPropertyCount),
        required: (properties: Array<string>, {fail}) => (data, ...rest) => properties.forEach((missingProperty) => {
            if (data[missingProperty] === undefined) {
                fail(
                    data,
                    ...rest,
                    'must have required property \'' + missingProperty + '\'',
                    {missingProperty}
                );
            }
        }),
        propertyNames: (value, {compile, fail}) => {
            const check = compile(value);

            return (data, path, state) => {
                for (const propertyName in data) {
                    const {errors} = state;
                    const count = errors.length;
                    check(propertyName, path, {errors, propertyName});
                    if (errors.length > count) {
                        fail(data, path, state, 'property name must be valid', {propertyName});
                    }
                }
            };
        },
        additionalProperties: (value, {compile, fail, schema}) => {
            const properties = getKeys(schema.properties);
            const patterns = getKeys(schema.patternProperties).map((pattern) => new RegExp(pattern, 'u'));
            const check = compile(value);

            return (data, path, state) => {
                for (const additionalProperty in data) {
                    if (
                        properties.includes(additionalProperty)
                        || patterns.some((pattern) => pattern.test(additionalProperty))
                    ) {
                        continue;
                    }

                    if (value === false) {
                        fail(data, path, state, 'must NOT have additional properties', {additionalProperty});
                    } else {
                        check(data[additionalProperty], appendPath(path, additionalProperty), state);
                    }
                }
            };
        },
        dependencies: (value, {compile, fail}) => {
            const keys = getKeys(value);
            const schemas = keys
                .filter((property) => !Array.isArray(value[property]))
                .map((property): [string, Check] => [property, compile(value[property], property)]);

            return (data, path, state) => {
                keys.forEach((property) => {
                    if (!Array.isArray(value[property]) || data[property] === undefined) {
                        return;
                    }

                    const depsCount = value[property].length;
                    const deps = value[property].join(', ');
                    value[property].forEach((missingProperty: string) => {
                        data[missingProperty] === undefined && fail(
                            data,
                            path,
                            state,
                            'must have ' + (depsCount === 1 ? 'property ' : 'properties ') + deps
                                + ' when property ' + property + ' is present',
                            {deps, depsCount, missingProperty, property}
                        );
                    });
                });
                schemas.forEach(([property, check]) => {
                    data[property] !== undefined && check(data, path, state);
                });
            };
        },
        properties: (value, {compile}) => {
            const checks = getKeys(value).map((key): [string, Check] => [key, compile(value[key], key)]);

            return (data, path, state) => checks.forEach(([key, check]) => {
                data[key] !== undefined && check(data[key], appendPath(path, key), state);
            });
        },
        patternProperties: (value, {compile}) => {
            const checks = getKeys(value)
                .map((key): [RegExp, Check] => [new RegExp(key, 'u'), compile(value[key], key)]);

            return (data, path, state) => checks.forEach(([pattern, check]) => {
                for (const key in data) {
                    pattern.test(key) && check(data[key], appendPath(path, key), state);
                }
            });
        },
    }],
];

const knownKeywords = new Set(
    ('$schema,$id,$defs,$vocabulary,$comment,$async,definitions,type,nullable,then,else,title,description,default,'
    + 'deprecated,readOnly,writeOnly,examples,contentMediaType,contentEncoding,contentSchema').split(',')
        .concat(...groups.map(([, keywords]) => Object.keys(keywords)))
);

const findById = (schema: any, id: string): any => {
    if (!schema || typeof schema !== 'object') {
        return;
    }

    if (schema.$id === id) {
        return schema;
    }

    for (const key in schema) {
        const result = findById(schema[key], id);
        if (result) {
            return result;
        }
    }
};

export default (rootSchema: JsonSchema): JsonSchemaValidator => {
    const references = new Map<string, Check>();

    const compile = (schema: JsonSchema, schemaPath: string): Check => {
        const createFail = (keyword: string, value: any): Context['fail'] =>
            (data, instancePath, {errors, propertyName}, message, params = {}) => {
                errors.push({
                    instancePath,
                    schemaPath: schemaPath + '/' + keyword,
                    keyword,
                    params,
                    message,
                    schema: value,
                    parentSchema: schema,
                    data,
                    ...(propertyName === undefined ? undefined : {propertyName}),
                });
            };

        if (typeof schema === 'boolean') {
            const fail = createFail('false schema', false);

            return (...args) => {
                schema || fail(...args, 'boolean schema is false');
            };
        }

        for (const keyword in schema) {
            // arrays are empty schemas, because PHP can not distinguish them from empty objects
            if (!Array.isArray(schema) && !knownKeywords.has(keyword)) {
                throw new Error('strict mode: unknown keyword: "' + keyword + '"');
            }
        }

        const {type}: {[keyword: string]: any} = schema;
        const schemaTypes = getTypes(schema);
        const failType = createFail('type', type);
        const checks: Array<Check> = [];
        let isTypeChecked = !schemaTypes.length;

        const compiledGroups = groups.map(([type, keywords]): [string | undefined, Array<Check>, boolean] => {
            const used = Object.keys(keywords).filter((keyword) => schema[keyword] !== undefined);
            const isTypeGroup = !!used.length && schemaTypes.length === 1 && schemaTypes[0] === type;
            isTypeChecked = isTypeChecked || isTypeGroup;

            return [
                type,
                used.map((keyword) => keywords[keyword](
                    schema[keyword],
                    {
                        compile: (childSchema, childKey, childKeyword = keyword) => compile(
                            childSchema,
                            schemaPath + '/' + childKeyword + (
                                childKey === undefined
                                    ? ''
                                    : '/' + encodeURIComponent(jsonpointer.escape(String(childKey)))
                            )
                        ),
                        fail: createFail(keyword, schema[keyword]),
                        resolve,
                        schema,
                    },
                    keyword
                )).filter(Boolean) as Array<Check>,
                isTypeGroup,
            ];
        });

        const checkType: Check = (data, path, state) => failType(
            data,
            path,
            state,
            'must be ' + type,
            {type}
        );

        // the type is checked together with the keywords for it, or else before all other keywords
        if (!isTypeChecked) {
            checks.push((data, ...rest) => {
                schemaTypes.some((type) => types[type](data)) || checkType(data, ...rest);
            });
        }

        compiledGroups.forEach(([type, groupChecks, isTypeGroup]) => {
            (groupChecks.length || isTypeGroup) && checks.push((data, ...rest) => {
                if (!type || types[type](data)) {
                    groupChecks.forEach((check) => check(data, ...rest));
                } else if (isTypeGroup) {
                    checkType(data, ...rest);
                }
            });
        });

        return (...args) => checks.forEach((check) => check(...args));
    };

    const resolve = (ref: string): Check => {
        if (!references.has(ref)) {
            const pointer = decodeURIComponent(ref.replace(/^#\/?$|^#(?=\/)/, ''));
            const schema = !pointer || pointer[0] === '/'
                ? jsonpointer.has(rootSchema as object, pointer)
                    ? jsonpointer.get(rootSchema as object, pointer)
                    : undefined
                : findById(rootSchema, ref);
            if (schema === undefined) {
                throw new Error('can\'t resolve reference ' + ref);
            }

            // ajv compiles schemas with further references on their own, so their schema paths start from the beginning
            const isSeparate = /"\$ref":/.test(JSON.stringify(schema));
            // schemas can contain themselves
            let check: Check;
            references.set(
                ref,
                (data, path, state) => check(data, path, isSeparate ? {errors: state.errors} : state)
            );
            check = compile(schema, isSeparate ? '#' : ref);
        }

        return references.get(ref)!;
    };

    const check = compile(rootSchema, '#');

    const validate: JsonSchemaValidator = (data) => {
        const errors: Array<JsonSchemaError> = [];
        check(data, '', {errors});
        validate.errors = errors.length ? errors : null;

        return !errors.length;
    };

    return validate;
};
