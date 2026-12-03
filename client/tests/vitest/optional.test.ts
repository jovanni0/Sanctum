import      { describe } from "vitest"
import      { expect }   from "vitest"
import      { it }       from "vitest"
import      { vi }       from "vitest"
import      { Optional } from "#lib/optional.ts"



describe("Optional.some / Optional.none", () =>
{
    it("some() is \"some\" and holds the value", () =>
    {
        const optional = Optional.some(42)

        expect(optional.kind).toBe("some")
        expect(optional.isSome()).toBe(true)
        expect(optional.isNone()).toBe(false)
        expect(optional.getOrNull()).toBe(42)
    })


    it("none() is \"none\"", () =>
    {
        const optional = Optional.none<number>()

        expect(optional.kind).toBe("none")
        expect(optional.isSome()).toBe(false)
        expect(optional.isNone()).toBe(true)
    })
})



describe("Optional.from", () =>
{
    it.each([
        ["null",      null],
        ["undefined", undefined],
    ])("%s is none", (_name, value) =>
    {
        expect(Optional.from(value).isNone()).toBe(true)
    })


    it.each([
        ["0",           0],
        ["an empty string", ""],
        ["false",       false],
        ["NaN",         Number.NaN],
        ["an empty object", {}],
        ["an empty array",  []],
    ])("%s is some, since only null and undefined mean absent", (_name, value) =>
    {
        const optional = Optional.from<unknown>(value)

        expect(optional.isSome()).toBe(true)
        expect(optional.getOrNull()).toBe(value)
    })
})



describe("getOrElse / getOrNull", () =>
{
    it("getOrElse on some returns the value, not the fallback", () =>
    {
        expect(Optional.some("value").getOrElse("fallback")).toBe("value")
    })


    it("getOrElse on none returns the fallback", () =>
    {
        expect(Optional.none<string>().getOrElse("fallback")).toBe("fallback")
    })


    it("getOrElse on some keeps a falsy value instead of using the fallback", () =>
    {
        expect(Optional.some(0).getOrElse(5)).toBe(0)
    })


    it("getOrNull on some returns the value", () =>
    {
        expect(Optional.some("value").getOrNull()).toBe("value")
    })


    it("getOrNull on none returns null", () =>
    {
        expect(Optional.none<string>().getOrNull()).toBeNull()
    })
})



describe("equals", () =>
{
    it("two somes with the same value are equal", () =>
    {
        expect(Optional.some(1).equals(Optional.some(1))).toBe(true)
    })


    it("two somes with different values are not equal", () =>
    {
        expect(Optional.some(1).equals(Optional.some(2))).toBe(false)
    })


    it("two nones are equal", () =>
    {
        expect(Optional.none<number>().equals(Optional.none())).toBe(true)
    })


    it("some and none are not equal, in either direction", () =>
    {
        expect(Optional.some(1).equals(Optional.none())).toBe(false)
        expect(Optional.none<number>().equals(Optional.some(1))).toBe(false)
    })


    it("objects are compared by reference: the same object is equal", () =>
    {
        const object = { id: 1 }

        expect(Optional.some(object).equals(Optional.some(object))).toBe(true)
    })


    it("objects are compared by reference: equal contents in different objects are not equal", () =>
    {
        expect(Optional.some({ id: 1 }).equals(Optional.some({ id: 1 }))).toBe(false)
    })
})



describe("valueEquals", () =>
{
    it("some equals its own value", () =>
    {
        expect(Optional.some("NO_WIFI").valueEquals("NO_WIFI")).toBe(true)
    })


    it("some doesn't equal another value", () =>
    {
        expect(Optional.some("NO_WIFI").valueEquals("ERROR")).toBe(false)
    })


    it("none never equals a value", () =>
    {
        expect(Optional.none<string>().valueEquals("NO_WIFI")).toBe(false)
    })
})



describe("flatMap", () =>
{
    it("on some, applies the transform to the value and returns its result", () =>
    {
        const result = Optional.some(2).flatMap(value => Optional.some(value * 10))

        expect(result.getOrNull()).toBe(20)
    })


    it("on some, a transform returning none gives none", () =>
    {
        const result = Optional.some(2).flatMap(() => Optional.none<number>())

        expect(result.isNone()).toBe(true)
    })


    it("on none, the transform isn't called and the result is none", () =>
    {
        const transform = vi.fn((value: number) => Optional.some(value * 10))

        const result = Optional.none<number>().flatMap(transform)

        expect(transform).not.toHaveBeenCalled()
        expect(result.isNone()).toBe(true)
    })


    it("can chain steps that may each be empty", () =>
    {
        const parse   = (raw: string): Optional<number> => Optional.from(Number.isNaN(Number(raw)) ? null : Number(raw))
        const halve   = (value: number): Optional<number> => value % 2 === 0 ? Optional.some(value / 2) : Optional.none()

        expect(Optional.some("8").flatMap(parse).flatMap(halve).getOrNull()).toBe(4)
        expect(Optional.some("7").flatMap(parse).flatMap(halve).isNone()).toBe(true)
        expect(Optional.some("x").flatMap(parse).flatMap(halve).isNone()).toBe(true)
    })
})
