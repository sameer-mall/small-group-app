import { RuleTester } from "eslint";
import { afterAll, describe, it } from "vitest";
import tseslint from "typescript-eslint";
import app from "./app-rules.mjs";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
Object.assign(RuleTester, { afterAll });

const { rules } = app;
const tester = new RuleTester();
const flagged = (code: string) => ({ code, errors: 1 });

tester.run("no-comments", rules["no-comments"], {
  valid: [
    "const a = 1;",
    "// eslint-disable-next-line no-console -- the reason\nconsole.log(1);",
    "/** @vitest-environment node */\nconst a = 1;",
    "// @ts-expect-error the reason\nconst a = 1;",
    '/// <reference types="node" />\nconst a = 1;',
  ],
  invalid: [
    flagged("// explains the next line\nconst a = 1;"),
    flagged("/** Describes a. */\nconst a = 1;"),
    flagged("// eslint-disable-next-line no-console\nconsole.log(1);"),
    flagged("// the eslint-disable below is temporary -- see the ticket\nconst a = 1;"),
    flagged("// eslint-disabled -- not a directive\nconst a = 1;"),
  ],
});

tester.run("no-effects-in-components", rules["no-effects-in-components"], {
  valid: ["const value = useMemo(() => 1, []);"],
  invalid: [flagged("useEffect(() => {}, []);"), flagged("useLayoutEffect(() => {}, []);")],
});

tester.run("no-timers-in-components", rules["no-timers-in-components"], {
  valid: ["clearTimeout(timer);", "timers.setTimeout(done, 10);"],
  invalid: [
    flagged("setTimeout(done, 10);"),
    flagged("window.requestAnimationFrame(done);"),
    flagged("const timer = setInterval(tick, 1000);"),
  ],
});

tester.run("no-numeric-timeouts", rules["no-numeric-timeouts"], {
  valid: [
    "await expectApp(row).toBeVisible();",
    "await expect(row).toBeVisible({ timeout: BUDGET_MS });",
    "test.setTimeout(BUDGET_MS);",
  ],
  invalid: [flagged("await expect(row).toBeVisible({ timeout: 30_000 });"), flagged("test.setTimeout(120_000);")],
});

tester.run("switch-on-discriminant", rules["switch-on-discriminant"], {
  valid: [
    "const f = (a) => { if (a.kind === 'x') return 1; return 2; };",
    "const f = (a, b) => { if (a.kind === 'x') return 1; if (b.kind === 'x') return 2; return 3; };",
    "const f = (a) => { if (a.kind === 'x' || a.kind === 'y') return 1; return 2; };",
    "const f = (a) => { if (a.name === 'x') return 1; if (a.name === 'y') return 2; return 3; };",
    "const f = (a) => { if (a.kind === 'x') return 1; const g = () => { if (a.kind === 'y') return 2; }; return g; };",
  ],
  invalid: [
    flagged("const f = (a) => { if (a.kind === 'x') return 1; else if (a.kind === 'y') return 2; return 3; };"),
    flagged("function f(a) { if (a.type === 'x') return 1; if ('y' === a.type) return 2; return 3; }"),
  ],
});

const typed = {
  parser: tseslint.parser,
  parserOptions: { projectService: { allowDefaultProject: ["*.ts"] }, tsconfigRootDir: import.meta.dirname },
};
const props = (code: string) => ({ code, filename: "props.ts", languageOptions: typed });
const NINE = "a: 1; b: 2; c: 3; d: 4; e: 5; f: 6; g: 7; h: 8; i: 9";
const FIVE = "a: 1; b: 2; c: 3; d: 4; e: 5";
const FOUR = "f: 6; g: 7; h: 8; i: 9";

tester.run("max-props", rules["max-props"], {
  valid: [
    props(`interface RowProps { ${FIVE} }`),
    props(`interface Settings { ${NINE} }`),
    props("interface FieldProps { value: string; onChange: () => void }"),
    props(`type ButtonProps = Pick<HTMLButtonElement, "id"> & { ${FIVE} };`),
  ],
  invalid: [
    { ...props(`interface RowProps { ${NINE} }`), errors: 1 },
    { ...props(`type RowProps = { ${NINE} };`), errors: 1 },
    { ...props(`interface Base { ${FIVE} }\ninterface RowProps extends Base { ${FOUR} }`), errors: 1 },
    { ...props(`type Base = { ${FIVE} };\ntype RowProps = Base & { ${FOUR} };`), errors: 1 },
  ],
});

tester.run("no-disable-directives", rules["no-disable-directives"], {
  valid: [
    "const a = 1;",
    "// the linter is fine here\nconst a = 1;",
    "// eslint-disabled is not a directive\nconst a = 1;",
  ],
  invalid: [
    flagged("// eslint-disable-next-line no-console -- the reason\nconsole.log(1);"),
    flagged("/* eslint-disable no-console */\nconsole.log(1);"),
  ],
});
