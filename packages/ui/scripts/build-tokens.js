import StyleDictionary    from "style-dictionary"
import { getTransforms  } from "@tokens-studio/sd-transforms"
import { register }       from "@tokens-studio/sd-transforms"



const TOKENS = "tokens"
const PENPOT_TYPOGRAPHY_KEYS = {
    fontFamilies:   "fontFamily",
    fontSizes:      "fontSize",
    fontWeights:    "fontWeight",
    lineHeights:    "lineHeight",
    letterSpacings: "letterSpacing",
}
const OUTPUTS = [
    {
        theme:      "light",
        selector:   ":root",
        include:    [ "primitives" ],
        source:     [ "base", "light" ],
        primitives: [ "space" ]
    },
    {
        theme:      "dark",
        selector:   ':root[data-theme="dark"]',
        include:    [ "primitives", "base"],
        source:     [ "dark" ],
        primitives: []
    },
]



/**
 * Maps token set to actual file.
 */
function toFiles(set_names)
{
    return set_names.map(set_name => `${TOKENS}/${set_name}.json`)
}


/**
 *  Rename Penpot-specific typography tokens.
 */
function renameTypographyKeys(node)
{
    if (typeof node !== "object" || node === null)
        return

    if (node.$type === "typography" && typeof node.$value === "object")
    {
        node.$value = Object.fromEntries(
            Object.entries(node.$value).map(([key, value]) => [PENPOT_TYPOGRAPHY_KEYS[key] ?? key, value]))
        return
    }

    for (const child of Object.values(node))
        renameTypographyKeys(child)
}


/**
 *  Register `sd-transforms` into StyleDictionary's registry so it can be used by name.
 */
await register(StyleDictionary)


StyleDictionary.registerTransformGroup({
    name:       "sanctum/css",
    transforms: [
        ...getTransforms({ platform: "css" }),
        ...StyleDictionary.hooks.transformGroups.css,
    ],
})


StyleDictionary.registerPreprocessor({
    name:         "sanctum/penpot-typography",
    preprocessor: dictionary => { renameTypographyKeys(dictionary); return dictionary },
})


/**
 *  Process the actual token files.
 */
for (const output of OUTPUTS)
{
    const style_dictionary = new StyleDictionary({
        include: toFiles(output.include),
        source:  toFiles(output.source),
        preprocessors: ["sanctum/penpot-typography", "tokens-studio"],
        platforms: {
            css: {
                transformGroup: "sanctum/css",
                buildPath:      "styles/",
                files: [{
                    destination: `tokens-${output.theme}.css`,
                    format:      "css/variables",
                    filter:      token => token.isSource || output.primitives.includes(token.path[0]),
                    options:     { selector: output.selector }
                }]
            }
        }
    })

    await style_dictionary.buildAllPlatforms()
}
