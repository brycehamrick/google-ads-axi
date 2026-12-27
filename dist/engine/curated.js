import { resolveResource } from "./catalog.js";
import { resourceCommand } from "./dispatch.js";
import { AxiError } from "axi-sdk-js";
/**
 * Curated commands own a few subcommands and hand everything else to the
 * generic engine for their resource, so `campaigns mutate` keeps working
 * next to `campaigns list` (the gam-axi CURATED_BY_RESOURCE pattern).
 */
export async function genericFallback(args, ctx, resourceKey) {
    const resource = resolveResource(resourceKey);
    if (resource === undefined) {
        throw new Error(`internal: unknown catalog resource ${resourceKey}`);
    }
    return resourceCommand(resource)(args, ctx);
}
/** True when the first arg is a verb the curated command does not own. */
export function isGenericVerb(args, owned) {
    const first = args[0];
    if (first === undefined)
        return false;
    if (owned.includes(first))
        return false;
    return !first.startsWith("-");
}
export function unknownSubcommand(commandPath, sub, valid) {
    return new AxiError(`${commandPath}: unknown subcommand "${sub}"`, "VALIDATION_ERROR", [`Valid: ${valid.join(", ")}`, `Run \`${commandPath} --help\` for usage`]);
}
