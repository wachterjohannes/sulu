import createAjv from '../../Ajv/createAjv';
import compileJsonSchema from '../compileJsonSchema';
// the schemas of all forms in the sulu-demo application, written by the classes in Metadata/SchemaMetadata
import suluSchemas from './schemas.json';

// deterministic random numbers, so that failures can be reproduced
const createRandom = (seed: number) => () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;

    return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

const NAMES = ['id', 'type', 'title', 'a/b', 'c~d', 'ü %', 'items', 'constructor', '0'];
const TYPES = ['number', 'integer', 'string', 'boolean', 'object', 'array', 'null'];
const SCALARS = [
    null, true, false, 0, -0, 1, 2, 3, 2.5, -7, 1e21, 0.3, '', 'a', 'abc', 'editor', '1', 'true', '😀😀', '\ud83d',
    'user@example.org', 'üser@exämple.org', '2024-02-29', '2023-02-29', '10:00:00', 'https://sulu.io/test',
    'e8b1f8a5-6f0c-4b5e-8f3e-0b1b0b1b0b1b', '__proto__',
];
const FORMATS = ['idn-email', 'email', 'date', 'time', 'uri', 'uuid', 'regex', 'int32', 'password'];
const PATTERNS = ['^a', '^\\d+$', 'b', '^[a-z]+$', '^.{2}$', '\\p{L}'];

const createGenerator = (random: () => number, isDraft7: boolean) => {
    const integer = (max: number) => Math.floor(random() * max);
    const pick = <T>(list: Array<T>): T => list[integer(list.length)];
    const chance = (probability: number) => random() < probability;
    const times = <T>(max: number, callback: (index: number) => T): Array<T> =>
        Array.from({length: integer(max + 1)}, (_, index) => callback(index));
    const names = () => [...new Set(times(4, () => pick(NAMES)))];

    const createData = (depth: number): any => {
        if (depth <= 0 || chance(0.4)) {
            return pick(SCALARS);
        }

        return chance(0.4)
            ? times(4, () => createData(depth - 1))
            : Object.fromEntries(names().map((name) => [name, chance(0.1) ? undefined : createData(depth - 1)]));
    };

    const createProperties = (depth: number) => ({
        ...(chance(0.85) ? {properties: Object.fromEntries(names().map((name) => [name,
            createSchema(depth - 1)]))} : {}),
        ...(chance(0.6) ? {required: names()} : {}),
    });

    // what the classes in Sulu\Bundle\AdminBundle\Metadata\SchemaMetadata return
    const sulu: Array<(depth: number) => any> = [
        () => ({const: chance(0.8) ? pick(SCALARS) : createData(1)}),
        () => ({type: 'null'}),
        () => ({not: {const: ''}}),
        () => ({type: TYPES}),
        () => ({
            type: chance(0.3) ? 'integer' : 'number',
            ...(chance(0.4) ? {minimum: integer(4)} : {}),
            ...(chance(0.4) ? {maximum: integer(4)} : {}),
            ...(chance(0.4) ? {multipleOf: pick([1, 2, 0.1, 0.5])} : {}),
        }),
        () => ({
            type: 'string',
            ...(chance(0.4) ? {minLength: integer(5)} : {}),
            ...(chance(0.4) ? {maxLength: integer(5)} : {}),
            ...(chance(0.4) ? {pattern: pick(PATTERNS)} : {}),
            ...(chance(0.4) ? {format: pick(FORMATS)} : {}),
        }),
        (depth) => ({
            type: 'array',
            items: createRepeatedSchema(depth - 1),
            ...(chance(0.4) ? {minItems: integer(4)} : {}),
            ...(chance(0.4) ? {maxItems: integer(4)} : {}),
            ...(chance(0.5) ? {uniqueItems: chance(0.8)} : {}),
        }),
        (depth) => ({
            type: 'object',
            ...createProperties(depth),
            ...(chance(0.3) ? {minProperties: integer(4)} : {}),
            ...(chance(0.3) ? {maxProperties: integer(4)} : {}),
        }),
        (depth) => ({
            ...(chance(0.5) ? {type: 'object', ...createProperties(depth)} : {}),
            ...(chance(0.6) ? {anyOf: [createSchema(depth - 1), ...times(2, () => createSchema(depth - 1))]} : {}),
            ...(chance(0.6) ? {allOf: [createSchema(depth - 1), ...times(2, () => createSchema(depth - 1))]} : {}),
        }),
        (depth) => ({
            if: chance(0.5)
                ? {type: 'object', properties: {type: {const: pick(SCALARS)}}, required: ['type']}
                : createSchema(depth - 1),
            ...(chance(0.7) ? {then: createSchema(depth - 1), ...(chance(0.4) ? {else: createSchema(depth - 1)} : {})}
                : {else: createSchema(depth - 1)}),
        }),
        () => ({$ref: '#/definitions/' + pick(['simple', 'nested', 'recursive'])}),
    ];

    let repeated = 0;

    // everything else that a class of an extension can return
    const others: Array<(depth: number) => any> = [
        () => chance(0.7),
        () => ({}),
        () => ({enum: [pick(SCALARS), createData(1)].filter((value, index, list) =>
            !index || JSON.stringify(value) !== JSON.stringify(list[0]))}),
        () => ({type: [...new Set([pick(TYPES), pick(TYPES)])]}),
        () => ({type: pick(TYPES), nullable: true, title: 'Title', description: 'Description', default: 1}),
        () => ({exclusiveMinimum: integer(3), exclusiveMaximum: integer(4)}),
        () => ({minLength: 2, minItems: 2, minProperties: 2, minimum: 2, format: pick(FORMATS)}),
        () => ({type: 'string', format: 'date', [pick(['formatMinimum', 'formatExclusiveMaximum'])]: '2024-02-01'}),
        (depth) => ({oneOf: [createSchema(depth - 1), ...times(3, () => createSchema(depth - 1))]}),
        (depth) => ({not: createSchema(depth - 1)}),
        (depth) => repeated
            ? {minItems: integer(2), uniqueItems: true}
            : {contains: createRepeatedSchema(depth - 1), minItems: integer(2), uniqueItems: true},
        (depth) => ({
            items: [createSchema(depth - 1), createSchema(depth - 1)],
            additionalItems: createRepeatedSchema(depth - 1),
        }),
        (depth) => ({propertyNames: createRepeatedSchema(depth - 1), ...createProperties(depth)}),
        (depth) => ({...createProperties(depth), additionalProperties: createRepeatedSchema(depth - 1)}),
        (depth) => ({
            patternProperties: {'^i|0': createRepeatedSchema(depth - 1), 'zz': true},
            additionalProperties: createRepeatedSchema(depth - 1),
        }),
        (depth) => ({dependencies: {id: names(), title: createSchema(depth - 1), 'a/b': ['type', 'items']}}),
        () => ({properties: {items: {$ref: '#'}}, minProperties: 1}),
        () => ({type: 'object', $ref: '#/definitions/a~1b%20c', required: ['id']}),
        () => ({$ref: '#named'}),
    ];

    function createSchema(depth: number): any {
        if (depth <= 0) {
            return pick(sulu.slice(0, 6))(0);
        }

        return pick(isDraft7 && chance(0.6) ? others : sulu)(depth);
    }

    // see "Refuse empty arrays for contains"
    function createRepeatedSchema(depth: number): any {
        repeated++;
        const schema = createSchema(depth);
        repeated--;

        return schema;
    }

    const createRootSchema = () => {
        const schema = createSchema(4);

        return typeof schema === 'boolean' ? schema : {
            ...schema,
            definitions: {
                simple: {type: 'object', properties: {title: {type: 'string', minLength: 2}}, required: ['id']},
                nested: {type: 'object', properties: {id: {$ref: '#/definitions/simple'}, 'a/b': {type: 'null'}}},
                recursive: {
                    type: 'object',
                    properties: {items: {type: 'array', items: {$ref: '#/definitions/recursive'}},
                        title: {type: 'string'}},
                    required: ['title'],
                },
                'a/b c': {properties: {title: {type: 'number'}}},
                named: {$id: '#named', type: ['string', 'object'], maxProperties: 2},
            },
        };
    };

    return {createData, createRootSchema};
};

const ajvOptions = {allErrors: true, allowUnionTypes: true, logger: false, verbose: true};

const expectEqual = (value: any, dataList: Array<any>) => {
    const schema = JSON.parse(JSON.stringify(value));
    const ajvValidate = createAjv(ajvOptions as any).compile(schema);
    const validate = compileJsonSchema(schema);
    let errorCount = 0;

    dataList.forEach((data) => {
        const isValid = validate(data);
        try {
            expect(isValid).toEqual(ajvValidate(data));
            expect(validate.errors).toEqual(ajvValidate.errors);
        } catch (error) {
            (error as Error).message += '\n\nSchema: ' + JSON.stringify(schema) + '\nData: ' + JSON.stringify(data);
            throw error;
        }
        errorCount += (validate.errors || []).length;
    });

    return errorCount;
};

test('Refuse empty arrays for contains', () => {
    const schema = {type: 'array', items: {contains: {type: 'string'}}};
    expect(expectEqual(schema, [[[]], [[], ['a']], [['a'], [1]]])).toBeGreaterThan(0);

    // ajv accepts them within a loop if the previous array was valid, because it does not reset its variable
    expect(createAjv().compile(schema)([['a'], []])).toBe(true);
    expect(compileJsonSchema(schema)([['a'], []])).toBe(false);
});

const SEEDS = parseInt(process.env.JSON_SCHEMA_SEEDS || '1');
const SCHEMAS = parseInt(process.env.JSON_SCHEMA_COUNT || '100');

test.each([
    ['the classes of Sulu', false],
    ['all of draft 7', true],
])('Return the same errors as ajv for generated schemas with %s', (name, isDraft7) => {
    let errorCount = 0;
    for (let seed = SEEDS * 1000; seed < SEEDS * 1000 + SCHEMAS; seed++) {
        const {createData, createRootSchema} = createGenerator(createRandom(seed), isDraft7);
        errorCount += expectEqual(createRootSchema(), Array.from({length: 15}, () => createData(4)));
    }

    expect(errorCount).toBeGreaterThan(SCHEMAS * 10);
});

/** Data which is often but not always valid for the schema. */
const createMatchingData = (schema: any, rootSchema: any, random: () => number): any => {
    const pick = (list: Array<any>) => list[Math.floor(random() * list.length)];
    const next = (childSchema: any) => createMatchingData(childSchema, rootSchema, random);
    if (random() < 0.1) {
        return pick(SCALARS);
    }
    if (schema.$ref) {
        return next(rootSchema.definitions[schema.$ref.replace('#/definitions/', '')]);
    }
    if ('const' in schema) {
        return schema.const;
    }
    if (schema.anyOf) {
        const data = next(pick(schema.anyOf));

        return schema.properties ? {...next({...schema, anyOf: undefined}), ...data} : data;
    }
    if (schema.allOf && !schema.properties) {
        const parts = schema.allOf.map((part: any) => part.if ? part : next(part));
        const block = pick(parts.filter((part: any) => part && part.if));

        return block
            ? {...next(block.then), ...next(block.if)}
            : Object.assign({}, ...parts.filter((part: any) => part && typeof part === 'object'));
    }
    if (schema.properties || schema.required) {
        return Object.fromEntries([...Object.keys(schema.properties || {}), ...schema.required || []]
            .filter(() => random() < 0.9)
            .map((name) => [name, next(schema.properties?.[name] || {})]));
    }
    if (schema.type === 'array') {
        return Array.from({length: Math.floor(random() * 4)}, () => next(schema.items));
    }

    return pick(SCALARS);
};

test.each(Object.keys(suluSchemas))('Return the same errors as ajv for the schema of the form "%s"', (key) => {
    const schema = suluSchemas[key as keyof typeof suluSchemas];
    const random = createRandom(key.length);
    const {createData} = createGenerator(random, false);

    expectEqual(schema, [
        ...Array.from({length: 40}, () => createMatchingData(schema, schema, random)),
        ...Array.from({length: 10}, () => createData(3)),
    ]);
});

test('Return the errors for the fields of blocks', () => {
    const validate = compileJsonSchema({
        type: 'object',
        properties: {
            blocks: {
                type: 'array',
                items: {
                    allOf: [
                        {
                            if: {type: 'object', properties: {type: {const: 'editor'}}, required: ['type']},
                            then: {type: 'object', properties: {title: {type: 'string', minLength: 3}},
                                required: ['id']},
                        },
                    ],
                },
            },
        },
        required: ['title'],
    });

    expect(validate({blocks: [{type: 'image'}, {title: 'a', type: 'editor'}]})).toEqual(false);
    expect(validate.errors?.map(({instancePath, keyword, message, params}) => [instancePath, keyword, message, params]))
        .toEqual([
            ['', 'required', 'must have required property \'title\'', {missingProperty: 'title'}],
            ['/blocks/1', 'required', 'must have required property \'id\'', {missingProperty: 'id'}],
            ['/blocks/1/title', 'minLength', 'must NOT have fewer than 3 characters', {limit: 3}],
            ['/blocks/1', 'if', 'must match "then" schema', {failingKeyword: 'then'}],
        ]);

    expect(validate({title: 'Title'})).toEqual(true);
    expect(validate.errors).toEqual(null);
});

test('Accept empty arrays as schemas because PHP can not distinguish them from empty objects', () => {
    const validate = compileJsonSchema({properties: {blocks: {type: 'array', items: {allOf: [[]]}}, title: []}} as any);

    expect(validate({blocks: [1], title: 1})).toEqual(true);
    expect(validate({blocks: 1})).toEqual(false);
});

test.each([
    [{type: 'text'}],
    [{type: 'object', properties: {title: {minLenght: 3}}}],
    [{type: 'string', format: 'unknown'}],
    [{type: 'string', format: 'toString'}],
    [{type: 'string', pattern: '('}],
    [{$ref: '#/definitions/missing'}],
    [{definitions: {a: {}}, items: {$ref: 'other'}}],
    [{type: 'string', format: 'uuid', formatMinimum: 'a'}],
])('Refuse a schema which ajv refuses as well: %j', (schema) => {
    expect(() => createAjv(ajvOptions as any).compile(schema)).toThrow();
    expect(() => compileJsonSchema(schema)).toThrow();
});
