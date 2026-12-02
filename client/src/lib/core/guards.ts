/**
 *  A function that checks, at runtime, whether a value has type `type_T`.
 *  Returning `true` narrows the value to `type_T` for TypeScript.
 */
export type Guard<type_T> = (value: unknown) => value is type_T


/**
 *  One guard per property of `type_T`, optional properties included (`-?`).
 *  The compiler rejects a shape with a missing or extra property, or with a guard too wide for its property.
 *
 *  Trap: an optional property (`note?: string`) still accepts a plain `Guard.string` at compile time, but that guard
 *  rejects `undefined` at runtime. Wrap guards for optional properties in `Guard.optional(...)`.
 */
export type Shape<type_T> = { [K in keyof type_T]-?: Guard<type_T[K]> }


/**
 *  The type a guard checks for.
 */
export type Guarded<type_G> = type_G extends Guard<infer type_T> ? type_T : never



/**
 *  Guards and guard builders. Declared as arrow-function properties, not methods, so they can be passed around
 *  as values (`Guard.string`) without losing `this` and without tripping the `unbound-method` lint rule.
 */
export const Guard = {
    /**
     *  A plain object: not `null`, not an array.
     */
    record: (value: unknown): value is Record<string, unknown> =>
        typeof value === "object" && value !== null && !Array.isArray(value),


    string: (value: unknown): value is string =>
        typeof value === "string",


    /**
     *  A finite number. `NaN` and `Infinity` are rejected: JSON can't represent them, so they only appear by mistake.
     */
    number: (value: unknown): value is number =>
        typeof value === "number" && Number.isFinite(value),


    boolean: (value: unknown): value is boolean =>
        typeof value === "boolean",


    /**
     *  Exactly this value, e.g. `Guard.literal("connected")`.
     */
    literal: <const type_L extends string | number | boolean>(expected: type_L): Guard<type_L> =>
        (value: unknown): value is type_L => value === expected,


    /**
     *  `undefined`, or what `guard` accepts. Use it for optional properties.
     */
    optional: <type_T>(guard: Guard<type_T>): Guard<type_T | undefined> =>
        (value: unknown): value is type_T | undefined => value === undefined || guard(value),


    /**
     *  `null`, or what `guard` accepts.
     */
    nullable: <type_T>(guard: Guard<type_T>): Guard<type_T | null> =>
        (value: unknown): value is type_T | null => value === null || guard(value),


    /**
     *  An array whose every element `item` accepts. An empty array is accepted.
     */
    arrayOf: <type_T>(item: Guard<type_T>): Guard<type_T[]> =>
        (value: unknown): value is type_T[] => Array.isArray(value) && value.every(element => item(element)),


    /**
     *  An object whose properties are each accepted by their guard in `shape`. Extra properties are allowed.
     */
    object: <type_T>(shape: Shape<type_T>): Guard<type_T> =>
        (value: unknown): value is type_T =>
        {
            if (!Guard.record(value))
            {
                return false
            }

            const record = value

            return (Object.keys(shape) as (keyof type_T & string)[]).every(key => shape[key](record[key]))
        },


    /**
     *  What at least one of `guards` accepts. Use it for unions, with one `Guard.object` per variant.
     */
    oneOf: <type_G extends Guard<unknown>[]>(...guards: type_G): Guard<Guarded<type_G[number]>> =>
        (value: unknown): value is Guarded<type_G[number]> => guards.some(guard => guard(value)),


    /**
     *  One of these exact values, e.g. `Guard.values(ACCOUNT_ROLES)`. Derive the type from the same list,
     *  so the type and the guard can't disagree.
     */
    values: <const type_V extends readonly (string | number | boolean)[]>(values: type_V): Guard<type_V[number]> =>
        (value: unknown): value is type_V[number] => (values as readonly unknown[]).includes(value),
}
