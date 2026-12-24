/** The part of `check` with no files and no network: it also runs in a browser. */
export { audit, type Found, type Issue, type Report, type Snapshot } from "./audit";
export { type Change, type Comparison, compare } from "./compare";
export { type Head, readHead } from "./html";
export { DIFF_RULES, type DiffRuleName, RULES, type Rule, type RuleName, type Severity } from "./rules";
