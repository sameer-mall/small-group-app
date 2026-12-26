import type { AST, Rule } from "eslint";
import type { Node, Program } from "typescript";

const DIRECTIVE =
  /^[\s*]*(eslint-(disable-next-line|disable-line|disable|enable)(?![\w-])[\s\S]* -- \S|prettier-ignore|@ts-expect-error|@vitest-environment|\/ <reference)/;

const TIMERS = "/^(setTimeout|setInterval|requestAnimationFrame|requestIdleCallback)$/";

type Comment = ReturnType<Rule.RuleContext["sourceCode"]["getAllComments"]>[number];
type IfTest = Parameters<NonNullable<Rule.NodeListener["IfStatement"]>>[0]["test"];

const restrict = (selectors: string[], message: string): Rule.RuleModule => ({
  meta: { type: "problem", schema: [] },
  create: (context) => {
    const refuse = (node: Rule.Node) => {
      context.report({ node, message });
    };
    return Object.fromEntries(selectors.map((selector) => [selector, refuse]));
  },
});

const restrictComments = (isRefused: (comment: Comment) => boolean, message: string): Rule.RuleModule => ({
  meta: { type: "suggestion", schema: [] },
  create: (context) => ({
    Program: () => {
      for (const comment of context.sourceCode.getAllComments()) {
        if (comment.loc && isRefused(comment)) context.report({ loc: comment.loc, message });
      }
    },
  }),
});

const isShebang = ({ type }: { type: string }) => type === "Shebang";

const noComments = restrictComments(
  (comment) => !isShebang(comment) && !DIRECTIVE.test(comment.value),
  "No comments. Say it with a name or a type, and put the reasoning in the pull request. Only lint and compiler directives with a reason stay.",
);

const DISCRIMINANTS = new Set(["kind", "type"]);

const discriminantOf = (test: IfTest) => {
  if (test.type !== "BinaryExpression" || test.operator !== "===") return null;
  const [member, literal] =
    test.left.type === "MemberExpression" ? [test.left, test.right] : [test.right, test.left];
  if (member.type !== "MemberExpression" || member.computed || literal.type !== "Literal") return null;
  const { property } = member;
  if (property.type !== "Identifier" && property.type !== "PrivateIdentifier") return null;
  if (typeof literal.value !== "string" || !DISCRIMINANTS.has(property.name)) return null;
  return member;
};

const switchOnDiscriminant: Rule.RuleModule = {
  meta: { type: "suggestion", schema: [] },
  create: (context) => {
    const seen: Set<string>[] = [];
    return {
      ":function": () => {
        seen.push(new Set());
      },
      ":function:exit": () => {
        seen.pop();
      },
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

interface TypeDeclaration {
  loc: AST.SourceLocation;
  id: { name: string };
}

interface InterfaceDeclaration extends TypeDeclaration {
  body: { body: unknown[] };
}

interface AliasDeclaration extends TypeDeclaration {
  typeAnnotation: { type: string; members?: unknown[] };
}

interface TypedServices {
  program: Program;
  esTreeNodeToTSNodeMap: { get: (node: unknown) => Node };
}

const isTyped = (services: unknown): services is TypedServices =>
  typeof services === "object" && services !== null && "program" in services && Boolean(services.program);

const maxProps: Rule.RuleModule = {
  meta: { type: "suggestion", schema: [] },
  create: (context) => {
    const services: unknown = context.sourceCode.parserServices;
    const countOf = ({ id }: TypeDeclaration, ownMembers: unknown[]) => {
      if (!isTyped(services)) return ownMembers.length;
      const checker = services.program.getTypeChecker();
      return checker
        .getPropertiesOfType(checker.getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(id)))
        .filter((property) => property.declarations?.some((d) => !d.getSourceFile().isDeclarationFile)).length;
    };
    const check = (node: TypeDeclaration, ownMembers: unknown[]) => {
      const { name } = node.id;
      if (!name.endsWith("Props")) return;
      const count = countOf(node, ownMembers);
      if (count <= MAX_PROPS) return;
      context.report({
        loc: node.loc,
        message: `${name} has ${count} members, more than ${MAX_PROPS}. Pass a smaller object, split the component, or move state into a hook.`,
      });
    };
    return {
      TSInterfaceDeclaration: (node: InterfaceDeclaration) => {
        check(node, node.body.body);
      },
      TSTypeAliasDeclaration: ({ typeAnnotation, ...node }: AliasDeclaration) => {
        check(node, typeAnnotation.type === "TSTypeLiteral" ? (typeAnnotation.members ?? []) : []);
      },
    };
  },
};

const noDisableDirectives = restrictComments(
  ({ value }) => /^\s*eslint-disable(-line|-next-line)?(?![\w-])/.test(value),
  "Fix the code instead of turning a lint rule off.",
);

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
