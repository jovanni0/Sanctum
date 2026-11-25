import StyleDictionary from "style-dictionary";
import { register }    from "@tokens-studio/sd-transforms";



const TOKENS = "tokens"
const OUTPUTS = [
    { theme: "light", selector: ":root",                    include: ["primitives"],         source: ["base", "light"] },
    { theme: "dark",  selector: ':root[data-theme="dark"]', include: ["primitives", "base"], source: ["dark"] },
]



/**
 * Maps token set to actual file.
 */
function toFiles(set_names)
{
    return set_names.map(set_name => `${TOKENS}/${set_name}.json`)
}



/**
 *  Register `sd-transforms` into StyleDictionary's registry so it can be used by name.
 */
void register(StyleDictionary)



/**
 *  Process the actual token files.
 */
for (const output of OUTPUTS)
{
    const style_dictionary = new StyleDictionary({
        include: toFiles(output.include),
        source:  toFiles(output.source),
        preprocessors: ["tokens-studio"],
        platforms: {
            css: {
                transformGroup: "tokens-studio",
                buildPath:      "styles/",
                files: [{
                    destination: `tokens-${output.theme}.css`,
                    format:      "css/variables",
                    filter:      token => token.isSource,
                    options:     { selector: output.selector }
                }]
            }
        }
    })

    await style_dictionary.buildAllPlatforms()
}
