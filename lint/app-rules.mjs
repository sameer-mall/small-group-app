const DIRECTIVE =
  /^[\s*]*(eslint-(disable-next-line|disable-line|disable|enable)(?![\w-]).* -- \S|prettier-ignore|@ts-expect-error|@vitest-environment|\/ <reference)/s;

const TIMERS = "/^(setTimeout|setInterval|requestAnimationFrame|requestIdleCallback)$/";

const restrict = (selectors, message) => ({
  meta: { type: "problem", schema: [] },
  create: (context) =>
    Object.fromEntries(
      selectors.map((selector) => [selector, (node) => context.report({ node, message })]),
    ),
});

const noComments = {
  meta: { type: "suggestion", schema: [] },
  create: (context) => ({
    Program: () => {
      for (const comment of context.sourceCode.getAllComments()) {
        if (comment.type === "Shebang" || DIRECTIVE.test(comment.value)) continue;
        context.report({
          loc: comment.loc,
          message:
            "No comments. Say it with a name or a type, and put the reasoning in the pull request. Only lint and compiler directives with a reason stay.",
        });
      }
    },
  }),
};

const DISCRIMINANTS = new Set(["kind", "type"]);
const FUNCTIONS = ["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"];

const discriminantOf = (test) => {
  if (test?.type !== "BinaryExpression" || test.operator !== "===") return null;
  const [member, literal] =
    test.left.type === "MemberExpression" ? [test.left, test.right] : [test.right, test.left];
  if (member.type !== "MemberExpression" || member.computed || literal.type !== "Literal") return null;
  if (typeof literal.value !== "string" || !DISCRIMINANTS.has(member.property.name)) return null;
  return member;
};

const switchOnDiscriminant = {
  meta: { type: "suggestion", schema: [] },
  create: (context) => {
    const seen = [];
    const enter = () => seen.push(new Set());
    const leave = () => seen.pop();
    return {
      ...Object.fromEntries(
        FUNCTIONS.flatMap((name) => [
          [name, enter],
          [`${name}:exit`, leave],
        ]),
      ),
      IfStatement: (node) => {
        const member = discriminantOf(node.test);
        const scope = seen.at(-1);
        if (!member || !scope) return;
        const key = context.sourceCode.getText(member);
        if (!scope.has(key)) {
          scope.add(key);
          return;
        }
        context.report({
          node: node.test,
          message: `Two or more if tests on ${key}. Switch on it instead, so the compiler checks every member.`,
        });
      },
    };
  },
};

const MAX_PROPS = 8;

const maxProps = {
  meta: { type: "suggestion", schema: [] },
  create: (context) => {
    const { program, esTreeNodeToTSNodeMap } = context.sourceCode.parserServices ?? {};
    const checker = program?.getTypeChecker();
    const countOf = (node, ownMembers) =>
      checker
        ? checker
            .getPropertiesOfType(checker.getTypeAtLocation(esTreeNodeToTSNodeMap.get(node.id)))
            .filter((property) =>
              property.declarations?.some((d) => !d.getSourceFile().isDeclarationFile),
            ).length
        : ownMembers.length;
    const check = (node, ownMembers) => {
      const { name } = node.id;
      if (!name.endsWith("Props")) return;
      const count = countOf(node, ownMembers);
      if (count <= MAX_PROPS) return;
      context.report({
        node,
        message: `${name} has ${count} members, more than ${MAX_PROPS}. Pass a smaller object, split the component, or move state into a hook.`,
      });
    };
    return {
      TSInterfaceDeclaration: (node) => check(node, node.body.body),
      TSTypeAliasDeclaration: (node) =>
        check(node, node.typeAnnotation.type === "TSTypeLiteral" ? node.typeAnnotation.members : []),
    };
  },
};

const noDisableDirectives = {
  meta: { type: "suggestion", schema: [] },
  create: (context) => ({
    Program: () => {
      for (const comment of context.sourceCode.getAllComments()) {
        if (!/^\s*eslint-disable(-line|-next-line)?(?![\w-])/.test(comment.value)) continue;
        context.report({
          loc: comment.loc,
          message: "Fix the code instead of turning a lint rule off.",
        });
      }
    },
  }),
};

const plugin = {
  rules: {
    "no-comments": noComments,
    "switch-on-discriminant": switchOnDiscriminant,
    "max-props": maxProps,
    "no-disable-directives": noDisableDirectives,
    "no-effects-in-components": restrict(
      ["CallExpression[callee.name=/^use(Layout)?Effect$/]"],
      "No effects in a component. Derive the value during render, or move the effect into a named use-* hook next to the state it syncs.",
    ),
    "no-timers-in-components": restrict(
      [
        `CallExpression:matches([callee.name=${TIMERS}], [callee.object.name=/^(window|globalThis)$/][callee.property.name=${TIMERS}])`,
      ],
      "No timers in a component. A timer here usually patches over state that should be derived. If the delay is the feature, give it a named use-* hook.",
    ),
    "no-numeric-timeouts": restrict(
      ["Property[key.name='timeout'] > Literal.value", "CallExpression[callee.property.name='setTimeout'] > Literal"],
      "No timeout numbers in a spec. Use a named wait from e2e/helpers.ts so one budget covers every spec.",
    ),
  },
};

export default plugin;
