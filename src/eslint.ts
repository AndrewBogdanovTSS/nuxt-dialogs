/** The entry `vue-hoverboard/eslint`: a rule for the one mistake that the types do not see (DEC-0002). It imports nothing. */

/** A node of any parser. ESLint has no types for those of TypeScript. */
type Node = { type: string, parent: Node } & Record<string, any>

interface Variable {
  name: string
  defs: { type: string, node: Node }[]
  references: { identifier: Node, writeExpr?: Node, isWrite: () => boolean }[]
}
interface Scope { set: Map<string, Variable>, upper: Scope | null }

interface Context {
  sourceCode: { getScope: (node: any) => any }
  report: (problem: { node: any, messageId: string }) => void
}

/** What stands around an expression in TypeScript, and in `signIn?.open()`, without a value of its own. */
const WRAPPERS = new Set(['ChainExpression', 'TSAsExpression', 'TSNonNullExpression', 'TSSatisfiesExpression', 'TSTypeAssertion'])

/** They have an `open()` too, and no auto-import has their name. */
const OF_BROWSER = new Set(['caches', 'document', 'globalThis', 'indexedDB', 'self', 'window'])

/** The files that a surface comes from by its name: `surfaces.ts` of the app, and all auto-imports of Nuxt. */
const FILE_OF_SURFACES = /^#imports$|(?:^|\/)surfaces(?:\.\w+)?$/

const unwrap = (node: Node): Node => WRAPPERS.has(node.type) ? unwrap(node.expression) : node

const isCallOf = (node: Node, name: string) => node.type === 'CallExpression' && node.callee.type === 'Identifier' && node.callee.name === name

const create = ({ sourceCode, report }: Context) => {
  const variableOf = (identifier: Node) => {
    for (let scope: Scope | null = sourceCode.getScope(identifier); scope; scope = scope.upper) {
      const variable = scope.set.get(identifier.name)
      if (variable) return variable
    }
    return undefined
  }

  /** A variable can get something that is made of itself, such as `later = await later`. */
  const asked = new Set<Variable>()
  /** Whether all that a variable ever gets passes the check, from its first line on. */
  const holds = (variable: Variable, check: (value: Node) => boolean) => {
    const { defs: [definition], references } = variable
    if (asked.has(variable) || definition?.type !== 'Variable' || definition.node.id.type !== 'Identifier' || !definition.node.init) return false
    asked.add(variable)
    const isEach = references.every((reference) => !reference.isWrite() || (reference.writeExpr !== undefined && check(reference.writeExpr)))
    asked.delete(variable)
    return isEach
  }

  const isSurface = (expression: Node): boolean => {
    const node = unwrap(expression)
    if (isCallOf(node, 'defineSurface') || isCallOf(node, 'useSurfaces')) return true
    // `surfaces.signIn`, after `import * as surfaces`
    if (node.type === 'MemberExpression') return node.object.type === 'Identifier' && isImported(node.object, 'ImportNamespaceSpecifier')
    if (node.type !== 'Identifier') return false
    const variable = variableOf(node)
    // Nobody has declared it here: an auto-import of Nuxt
    if (!variable?.defs.length) return !OF_BROWSER.has(node.name)
    return isImported(node, 'ImportSpecifier') || holds(variable, isSurface)
  }
  const isImported = (identifier: Node, how: string) => {
    const definition = variableOf(identifier)?.defs[0]
    return definition?.type === 'ImportBinding' && definition.node.type === how && FILE_OF_SURFACES.test(definition.node.parent.source.value)
  }

  /** `signIn.open`, or the `open` of `const { open } = useSurfaces()`. */
  const isOpen = (callee: Node) => {
    if (callee.type === 'MemberExpression') return !callee.computed && callee.property.name === 'open' && isSurface(callee.object)
    if (callee.type !== 'Identifier') return false
    const definition = variableOf(callee)?.defs[0]
    return definition?.type === 'Variable' && definition.node.id.type === 'ObjectPattern'
      && Boolean(definition.node.init) && isCallOf(definition.node.init, 'useSurfaces')
      && definition.node.id.properties.some(({ key, value }: Node) => key?.name === 'open' && value.name === callee.name)
  }

  /** The result of `open()`, or the promise of it. That is always true as well. */
  const isResult = (expression: Node): boolean => {
    const node = unwrap(expression)
    if (node.type === 'AwaitExpression') return isResult(node.argument)
    if (node.type === 'CallExpression') return isOpen(unwrap(node.callee))
    if (node.type !== 'Identifier') return false
    const variable = variableOf(node)
    return variable !== undefined && (holds(variable, isResult) || isAnswer(variable))
  }
  /** The `ok` of `signIn.open().then((ok) => ...)`. */
  const isAnswer = ({ name, defs: [definition], references }: Variable) => {
    if (definition?.type !== 'Parameter' || references.some((reference) => reference.isWrite())) return false
    const { node } = definition
    const call = node.parent
    return node.params[0]?.type === 'Identifier' && node.params[0].name === name
      && call.type === 'CallExpression' && call.arguments[0] === node
      && call.callee.type === 'MemberExpression' && call.callee.property.name === 'then' && isResult(call.callee.object)
  }

  /** A condition, and the right side of an `&&` or `||` in one. The left side is a condition of its own. */
  const check = (condition?: Node | null): void => {
    if (!condition) return
    const node = unwrap(condition)
    if (node.type === 'LogicalExpression' && node.operator !== '??') check(node.right)
    else if (isResult(node)) report({ node, messageId: 'always' })
  }
  const checkTest = ({ test }: any) => check(test)

  return {
    IfStatement: checkTest,
    ConditionalExpression: checkTest,
    WhileStatement: checkTest,
    DoWhileStatement: checkTest,
    ForStatement: checkTest,
    UnaryExpression: ({ operator, argument }: any) => {
      if (operator === '!') check(argument)
    },
    LogicalExpression: ({ operator, left }: any) => {
      if (operator !== '??') check(left)
    }
  }
}

/** The plugin for ESLint. `no-result-as-condition` reports `if (await surface.open())`: the result is an object, so that is always true. */
const plugin = {
  meta: { name: 'vue-hoverboard' },
  rules: {
    'no-result-as-condition': {
      meta: {
        type: 'problem' as const,
        docs: { description: 'The result of `open()` is an object, so it cannot be a condition' },
        messages: {
          always: "This is always true, also when the user has said no: `open()` gives an object. Check `status === 'resolved'`"
        },
        schema: []
      },
      create
    }
  }
}

export default plugin
