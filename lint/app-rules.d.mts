import type { Rule } from "eslint";

type RuleName =
  | "no-comments"
  | "switch-on-discriminant"
  | "max-props"
  | "no-disable-directives"
  | "no-effects-in-components"
  | "no-timers-in-components"
  | "no-numeric-timeouts";

declare const plugin: { rules: Record<RuleName, Rule.RuleModule> };

export default plugin;
