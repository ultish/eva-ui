// Generates the component docs from demo-app/app/docs (hand-written prose and
// runnable examples) and the TypeScript of the packages (the API). See
// docs/COMPONENT-DOCS.md.
//   node scripts/docs.mjs write   rewrite the committed output
//   node scripts/docs.mjs check   fail on a missing description or stale output
//   node scripts/docs.mjs build   write llms.txt and the markdown the site serves
//   --root <dir>                  read and write that copy of the repo (tests)
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { classNames } from './class-names-data.mjs';

const REPO = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(join(REPO, 'demo-app/package.json'));
const ts = require('typescript');
// The template preprocessor the gts tooling already installs. Borrowed, not
// added: a new lockfile entry breaks the offline installs.
const { Preprocessor } = createRequire(
  require.resolve('prettier-plugin-ember-template-tag'),
)('content-tag');

const args = process.argv.slice(2);
const command = args[0];
const rootFlag = args.indexOf('--root');
const ROOT = resolve(rootFlag < 0 ? REPO : args[rootFlag + 1]);
const DOCS = join(ROOT, 'demo-app/app/docs');
const GENERATED = 'demo-app/app/docs/generated.json';
// specimen to page slug: all a gallery page needs of the docs
const SPECIMENS = 'demo-app/app/docs/specimens.json';
const ADDONS = ['eva-ember', 'eva-ember-flow', 'eva-ember-topo', 'eva-ember-post'];

const read = (file) => readFileSync(join(ROOT, file), 'utf8');
const oneLine = (text) => text.replace(/\s+/g, ' ').trim();

// ---- reading the packages ---------------------------------------------------

// A .gts module is read as <name>.gts.ts: its templates preprocessed away and
// its imports of other .gts files renamed the same way.
const preprocessor = new Preprocessor();
const renameGts = (code) => code.replace(/(from\s+['"][^'"]+\.gts)(['"])/g, '$1.ts$2');
const virtual = (file) => {
  if (!file.endsWith('.gts.ts')) {
    const text = ts.sys.readFile(file);
    return text !== undefined && file.endsWith('.ts') ? renameGts(text) : text;
  }
  const source = ts.sys.readFile(file.slice(0, -3));
  if (source === undefined) return undefined;
  return renameGts(preprocessor.process(source, { filename: file.slice(0, -3) }).code);
};

function program(files) {
  const options = {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    allowImportingTsExtensions: true,
    experimentalDecorators: true,
    noEmit: true,
    noLib: true,
    types: [],
  };
  const host = ts.createCompilerHost(options);
  host.readFile = virtual;
  host.fileExists = (file) => virtual(file) !== undefined;
  host.getSourceFile = (file, version) => {
    const text = virtual(file);
    return text === undefined ? undefined : ts.createSourceFile(file, text, version, true);
  };
  return ts.createProgram(files, options, host);
}

/** Every name a package index exports, with the source file that declares it. */
function indexExports(pkg) {
  const file = join(ROOT, 'packages', pkg, 'src/index.ts');
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.ESNext, true);
  const out = [];
  for (const statement of source.statements) {
    if (!ts.isExportDeclaration(statement) || !statement.moduleSpecifier) continue;
    const from = statement.moduleSpecifier.text.replace(/^\.\//, '');
    for (const element of statement.exportClause?.elements ?? []) {
      out.push({
        name: element.name.text,
        local: (element.propertyName ?? element.name).text,
        from,
      });
    }
  }
  return out;
}

/** A parameter as a caller sees it: a destructured one has no name of its own. */
const parameter = (p) =>
  ts.isIdentifier(p.name)
    ? p.getText()
    : `input${p.initializer || p.questionToken ? '?' : ''}: ${p.type.getText()}`;

/** Descriptions TypeScript ended early, at a bare `@name` it read as a JSDoc tag. */
const cutOff = new Set();

const describe = (checker, symbol) => {
  for (const { name } of symbol.getJsDocTags(checker)) {
    if (name === 'default') continue;
    const owner = symbol.declarations[0].parent;
    const type = ts.isInterfaceDeclaration(owner) || ts.isClassDeclaration(owner) ? owner.name.text : null;
    const label = type && type !== 'Signature' ? `${type}.${symbol.getName()}` : symbol.getName();
    cutOff.add(`the description of ${label} is cut off at "@${name}" (write it in backticks)`);
  }
  return oneLine(ts.displayPartsToString(symbol.getDocumentationComment(checker)));
};

const tag = (checker, symbol, name) => {
  const found = symbol.getJsDocTags(checker).find((t) => t.name === name);
  return found ? oneLine(ts.displayPartsToString(found.text)) : null;
};

/** The members of a type, with their types as written in the source. */
function members(checker, type) {
  return checker.getPropertiesOfType(type).map((symbol) => {
    const declaration = symbol.declarations[0];
    const written =
      ts.isMethodSignature(declaration) || ts.isMethodDeclaration(declaration)
        ? `(${declaration.parameters.map(parameter).join(', ')}) => ${declaration.type?.getText() ?? 'void'}`
        : (declaration.type?.getText() ?? checker.typeToString(checker.getTypeOfSymbolAtLocation(symbol, declaration)));
    return {
      name: symbol.getName(),
      type: oneLine(written),
      required: !(symbol.flags & ts.SymbolFlags.Optional),
      default: tag(checker, symbol, 'default'),
      description: describe(checker, symbol),
    };
  });
}

function componentApi(checker, name, declaration) {
  const heritage = declaration.heritageClauses?.[0]?.types[0]?.typeArguments?.[0];
  if (!heritage) throw new Error(`${name}: no signature on the class`);
  const signature = checker.getTypeFromTypeNode(heritage);
  const part = (key) => checker.getPropertyOfType(signature, key);
  const typeOf = (symbol) => checker.getTypeOfSymbolAtLocation(symbol, declaration);
  const element = part('Element');
  return {
    name,
    args: part('Args') ? members(checker, typeOf(part('Args'))) : [],
    blocks: part('Blocks') ? members(checker, typeOf(part('Blocks'))) : [],
    element: element
      ? {
          type: oneLine(element.declarations[0].type.getText()),
          description: describe(checker, element),
        }
      : null,
  };
}

/** A class a caller constructs: its constructor and public members. */
function classApi(checker, name, declaration) {
  const { description, members } = serviceApi(checker, name, declaration);
  const built = declaration.members.find(ts.isConstructorDeclaration);
  const parameters = (built?.parameters ?? []).map((p) => `${p.name.getText()}${p.initializer || p.questionToken ? '?' : ''}: ${p.type.getText()}`);
  return { name, signature: oneLine(`new ${name}(${parameters.join(', ')})`), description, members };
}

/** The public methods and tracked state of a service class. */
function serviceApi(checker, name, declaration) {
  const list = [];
  for (const member of declaration.members) {
    if (!member.name || ts.isConstructorDeclaration(member) || ts.isPrivateIdentifier(member.name)) continue;
    const hidden = ts.getCombinedModifierFlags(member) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected);
    if (hidden) continue;
    const symbol = checker.getSymbolAtLocation(member.name);
    const fn = member.initializer && ts.isArrowFunction(member.initializer) ? member.initializer : null;
    const signature = fn
      ? `(${fn.parameters.map(parameter).join(', ')}) => ${fn.type?.getText() ?? 'void'}`
      : ts.isMethodDeclaration(member)
        ? `(${member.parameters.map(parameter).join(', ')}) => ${member.type?.getText() ?? 'void'}`
        : (member.type?.getText() ?? checker.typeToString(checker.getTypeOfSymbolAtLocation(symbol, declaration)));
    list.push({
      name: member.name.getText(),
      type: oneLine(signature),
      description: describe(checker, symbol),
    });
  }
  return { name, key: name.replace(/Service$/, '').toLowerCase(), description: describe(checker, checker.getSymbolAtLocation(declaration.name)), members: list };
}

function packageApi(content) {
  cutOff.clear();
  const api = { components: [], services: [], types: [], functions: [] };
  if (!content.sources.length) return api;
  const src = join(ROOT, 'packages', content.package, 'src');
  const virtualName = (file) => join(src, file.endsWith('.gts') ? `${file}.ts` : file);
  const names = indexExports(content.package).filter((e) => content.sources.includes(e.from));
  const built = program(content.sources.map(virtualName));
  const checker = built.getTypeChecker();
  for (const { name, local, from } of names) {
    const source = built.getSourceFile(virtualName(from));
    const module = checker.getSymbolAtLocation(source);
    const symbol = checker.getExportsOfModule(module).find((s) => s.getName() === local);
    const declaration = symbol.declarations[0];
    if (ts.isClassDeclaration(declaration)) {
      if (from.startsWith('services/'))
        // the registry name is the file's, so `services/eva-post.ts` is `eva-post`
        api.services.push({ ...serviceApi(checker, name, declaration), key: from.slice('services/'.length, -'.ts'.length) });
      else if (declaration.heritageClauses) api.components.push(componentApi(checker, name, declaration));
      else (api.classes ??= []).push(classApi(checker, name, declaration));
    } else if (ts.isFunctionDeclaration(declaration)) {
      const parameters = declaration.parameters.map(parameter).join(', ');
      api.functions.push({
        name,
        signature: oneLine(`${name}(${parameters}): ${declaration.type?.getText() ?? 'void'}`),
        description: describe(checker, symbol),
      });
    } else if (ts.isInterfaceDeclaration(declaration)) {
      // a component's signature is its arguments, already listed above it
      if (name.endsWith('Signature')) continue;
      api.types.push({
        name,
        definition: null,
        description: describe(checker, symbol),
        members: members(checker, checker.getDeclaredTypeOfSymbol(symbol)),
      });
    } else if (ts.isExportAssignment(declaration)) {
      // export default modifier((element: T, positional, named) => ...)
      const [element, ...rest] = declaration.expression.arguments[0].parameters;
      api.functions.push({
        name,
        signature: oneLine(`{{${name}${rest.length ? ' ...' : ''}}} on an ${element.type.getText()}`),
        description: describe(checker, symbol),
      });
    } else if (ts.isVariableDeclaration(declaration)) {
      api.functions.push({
        name,
        // a computed value reads better as its type than as its expression
        signature: oneLine(
          declaration.type
            ? `const ${name}: ${declaration.type.getText()}`
            : ts.isBinaryExpression(declaration.initializer) || ts.isPropertyAccessExpression(declaration.initializer)
              ? `const ${name}: ${checker.typeToString(checker.getTypeOfSymbolAtLocation(symbol, declaration))}`
              : `const ${name} = ${declaration.initializer.getText()}`,
        ),
        description: describe(checker, symbol),
      });
    } else {
      api.types.push({
        name,
        definition: oneLine(declaration.type.getText()),
        description: describe(checker, symbol),
        members: [],
      });
    }
  }
  return api;
}

// ---- the pages --------------------------------------------------------------

const contents = () =>
  readdirSync(join(DOCS, 'content'))
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => JSON.parse(readFileSync(join(DOCS, 'content', file), 'utf8')));

const example = (file) => readFileSync(join(DOCS, 'examples', `${file}.gts`), 'utf8');

function undescribed(slug, api) {
  const problems = [];
  const need = (ok, what) => {
    if (!ok.description) problems.push(`${slug}: ${what} has no description`);
  };
  for (const component of api.components) {
    for (const arg of component.args) need(arg, `argument "${arg.name}"`);
    for (const block of component.blocks) need(block, `block "${block.name}"`);
    if (component.element) need(component.element, `the ...attributes element of ${component.name}`);
  }
  for (const service of api.services) {
    need(service, `service ${service.name}`);
    for (const member of service.members) need(member, `service member "${member.name}"`);
  }
  for (const entry of api.classes ?? []) {
    need(entry, `class ${entry.name}`);
    for (const member of entry.members) need(member, `member "${entry.name}.${member.name}"`);
  }
  for (const type of api.types) {
    need(type, `type ${type.name}`);
    for (const member of type.members) need(member, `member "${type.name}.${member.name}"`);
  }
  for (const fn of api.functions) need(fn, `function ${fn.name}`);
  // a type the generator could not resolve comes out as `any`
  const typed = (text, what) => {
    if (/\bany\b/.test(text)) problems.push(`${slug}: ${what} is documented as any`);
  };
  for (const fn of api.functions) typed(fn.signature, fn.name);
  for (const component of api.components) for (const arg of component.args) typed(arg.type, `@${arg.name}`);
  for (const owner of [...api.services, ...(api.classes ?? []), ...api.types])
    for (const member of owner.members) typed(member.type, `${owner.name}.${member.name}`);
  return problems;
}

// What a component, service or modifier is built from. Matched by the module an
// identifier is imported from, so it needs no installed types.
const FRAMEWORK = ['@glimmer/component', '@ember/component', '@ember/component/template-only', '@ember/service', 'ember-modifier', '@ember/template-compiler'];

/** Whether an expression or type name leads back to one of those modules. */
function fromFramework(checker, node) {
  while (node && !ts.isIdentifier(node))
    node = ts.isTypeReferenceNode(node) ? node.typeName : (node.expression ?? node.left);
  const symbol = node && checker.getSymbolAtLocation(node);
  if (!symbol) return false;
  let at = symbol.declarations?.[0];
  while (at && !ts.isImportDeclaration(at) && !ts.isSourceFile(at)) at = at.parent;
  if (at && ts.isImportDeclaration(at) && FRAMEWORK.includes(at.moduleSpecifier.text)) return true;
  // a base class or factory of the package's own
  const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  return target.declarations?.some((d) => ts.isClassDeclaration(d) && extendsFramework(checker, d)) ?? false;
}

const extendsFramework = (checker, declaration) =>
  declaration.heritageClauses?.some(
    (clause) => clause.token === ts.SyntaxKind.ExtendsKeyword && fromFramework(checker, clause.types[0].expression),
  ) ?? false;

/** Whether an exported declaration is a component, a service or a modifier. */
function needsPage(checker, declaration, folder) {
  if (ts.isClassDeclaration(declaration)) return folder || extendsFramework(checker, declaration);
  // a default export from one of those folders is the thing the file is for
  if (ts.isExportAssignment(declaration) && folder) return true;
  if (!ts.isVariableDeclaration(declaration) && !ts.isExportAssignment(declaration)) return false;
  // `const Plate: TOC<...> = ...`, `modifier(...)`, `<template>` with or without `satisfies`
  if (declaration.type && fromFramework(checker, declaration.type)) return true;
  let value = ts.isExportAssignment(declaration) ? declaration.expression : declaration.initializer;
  while (value && (ts.isSatisfiesExpression(value) || ts.isAsExpression(value) || ts.isParenthesizedExpression(value)))
    value = value.expression;
  return Boolean(value && ts.isCallExpression(value) && fromFramework(checker, value.expression));
}

/** The exported names of a package that are components, services or modifiers. */
function publicParts(pkg) {
  const index = join(ROOT, 'packages', pkg, 'src/index.ts');
  const built = program([index]);
  const checker = built.getTypeChecker();
  const module = checker.getSymbolAtLocation(built.getSourceFile(index));
  const src = join(ROOT, 'packages', pkg, 'src/');
  return checker.getExportsOfModule(module).flatMap((exported) => {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const declaration = symbol.declarations?.[0];
    if (!declaration) return [];
    const file = declaration.getSourceFile().fileName;
    const folder = file.startsWith(src) && /^(components|services|modifiers)\//.test(file.slice(src.length));
    return needsPage(checker, declaration, folder) ? [exported.getName()] : [];
  });
}

/**
 * Public components, services and modifiers (however a package index exports
 * them) and gallery specimens that no page documents.
 */
function withoutPage(pages) {
  const out = [];
  const covered = new Set(pages.flatMap((p) => p.specimens));
  const documented = new Set(
    pages.flatMap((p) =>
      [...p.api.components, ...p.api.services, ...(p.api.classes ?? []), ...p.api.functions].map((e) => `${p.package} ${e.name}`),
    ),
  );
  for (const pkg of ADDONS) {
    for (const name of publicParts(pkg)) {
      if (!documented.has(`${pkg} ${name}`)) out.push(`${name} (${pkg})`);
    }
  }
  const app = join(ROOT, 'demo-app/app');
  const specimens = new Set();
  for (const file of readdirSync(app, { recursive: true })) {
    if (!file.endsWith('.gts') || file.startsWith('docs')) continue;
    const text = readFileSync(join(app, file), 'utf8');
    for (const [, slug] of text.matchAll(/(?:<Specimen\s+@name=|data-component=)"([a-z0-9-]+)"/g))
      specimens.add(slug);
  }
  for (const slug of [...specimens].sort()) if (!covered.has(slug)) out.push(`gallery: ${slug}`);
  return out;
}

// ---- markdown ---------------------------------------------------------------

const fence = (code, lang = '') => ['```' + lang, code.trimEnd(), '```'].join('\n');
const bullets = (list) => list.map((item) => `- ${item}`).join('\n');
const named = (list) => bullets(list.map((i) => `\`${i.name}\`: ${i.description}`));

const argLine = (prefix) => (a) =>
  `- \`${prefix}${a.name}\` (\`${a.type}\`, ${a.required ? 'required' : 'optional'}${a.default ? `, default \`${a.default}\`` : ''}): ${a.description}`;

function apiMarkdown(page) {
  const out = [];
  if (page.css) {
    const { classes, markup, attributes, variables } = page.css;
    if (classes?.length) out.push('### Classes', named(classes));
    if (markup?.length) out.push('### Required markup', bullets(markup));
    if (attributes?.length) out.push('### Data and ARIA attributes', named(attributes));
    if (variables?.length) out.push('### CSS variables', named(variables));
  }
  for (const c of page.api.components) {
    out.push(`### \`<${c.name}>\` arguments`, c.args.length ? c.args.map(argLine('@')).join('\n') : 'None.');
    out.push('Blocks: ' + (c.blocks.length ? '' : 'none.'));
    if (c.blocks.length) out.push(named(c.blocks));
    if (c.element) out.push(`\`...attributes\` goes to an \`${c.element.type}\`: ${c.element.description}`);
  }
  for (const s of page.api.services) {
    out.push(`### \`${s.key}\` service (\`${s.name}\`)`, s.description);
    out.push(bullets(s.members.map((m) => `\`${m.name}\` (\`${m.type}\`): ${m.description}`)));
  }
  for (const c of page.api.classes ?? []) {
    out.push(`### Class \`${c.name}\``, c.description, fence(c.signature, 'ts'));
    out.push(bullets(c.members.map((m) => `\`${m.name}\` (\`${m.type}\`): ${m.description}`)));
  }
  if (page.api.types.length) out.push('### Exported types');
  for (const t of page.api.types) {
    out.push(`#### \`${t.name}\``, t.description);
    out.push(t.definition ? fence(`type ${t.name} = ${t.definition};`, 'ts') : t.members.map(argLine('')).join('\n'));
  }
  if (page.api.functions.length) {
    out.push('### Helpers');
    for (const f of page.api.functions) out.push(`- \`${f.signature}\`: ${f.description}`);
  }
  return out;
}

function markdown(page, pages) {
  const related = page.related.map((r) => {
    // a link only where the target file ships in the same package
    const same = pages.find((p) => p.slug === r.slug && p.package === page.package);
    return `${same ? `[${r.name}](${r.slug}.md)` : r.name}: ${r.note}`;
  });
  return (
    [
      `# ${page.title}`,
      `${page.summary} Package: \`${page.package}\`.`,
      '## When to use it',
      ...page.purpose,
      '## Install and setup',
      ...page.install.flatMap((step) => [step.text, fence(step.code)]),
      '## Examples',
      ...page.examples.flatMap((e) => [`### ${e.title}`, e.text, fence(example(e.file), 'gts')]),
      '## API',
      ...apiMarkdown(page),
      '## Accessibility and keyboard',
      bullets(page.accessibility),
      '## Themes',
      bullets(page.themes),
      '## Related',
      bullets(related),
    ].join('\n\n') + '\n'
  );
}

const GUIDE = JSON.parse(readFileSync(join(DOCS, 'getting-started.json'), 'utf8'));
const guideMarkdown = () =>
  [`# ${GUIDE.title}`, GUIDE.summary, ...GUIDE.steps.flatMap((s) => [`## ${s.title}`, s.text, fence(s.code)])].join('\n\n') + '\n';

const CLASSES = classNames(ROOT);
const CLASS_DATA = 'demo-app/app/docs/class-names.generated.json';

/** `shipped`: whether a component's markdown sits beside this file. */
function classNamesMarkdown(data, shipped = () => true) {
  // a `|` in a cell would end it
  const cell = (text) => text.replaceAll('|', '\\|');
  const table = (head, rows) =>
    [head, head.map(() => '---'), ...rows].map((row) => `| ${row.map(cell).join(' | ')} |`).join('\n');
  const code = (name) => `\`${name}\``;
  return (
    [
      `# ${data.title}`,
      data.summary,
      ...data.intro,
      '## Aliases of a daisyUI class',
      table(
        ['Eva name', 'daisyUI class', 'Meaning', 'How they look different in the Eva themes'],
        data.aliases.map((a) => [code(a.name), code(a.daisy), a.description, a.differs]),
      ),
      '## Extra variants of a daisyUI component',
      table(
        ['Class', 'Component', 'What it does', 'Nearest daisyUI equivalent'],
        data.variants.map((v) => [code(v.name), v.component, v.description, v.nearest]),
      ),
      '## CSS for the standard daisyUI themes',
      data.port,
      fence(data.block, 'css'),
      '## Eva-only parts',
      ...data.parts.flatMap((part) => [
        `### ${part.component}`,
        shipped(part)
          ? `Component page: [${part.docs}](${part.docs}.md)`
          : `Component page: \`${part.docs}.md\` in the \`${part.package}\` package.`,
        table(
          ['Class', 'Purpose', 'Belongs on', 'Eva variables it reads'],
          part.classes.map((c) => [code(c.name), c.description, c.on, c.reads.map(code).join(' ') || 'None']),
        ),
      ]),
      '## Variables a port needs to define',
      data.variables,
      ...data.needed.map((group) => `- ${group.title}: ${group.names.map(code).join(', ')}`),
      '## Not listed',
      data.internal,
    ].join('\n\n') + '\n'
  );
}

const llms = (pages) =>
  [
    '# eva-ui',
    '> Evangelion (EVA-UI) themes for daisyUI v5 (`eva-daisyui`, CSS only) and Ember components (`eva-ember`). One markdown file per documented component.',
    '## Start here',
    bullets([
      `[${GUIDE.title}](docs/getting-started.md): ${GUIDE.summary}`,
      `[${CLASSES.data.title}](docs/class-names.md): ${CLASSES.data.summary}`,
    ]),
    '## Components',
    bullets(
      pages.map((p) => {
        const names = [...p.api.components, ...p.api.services, ...(p.api.classes ?? [])].map((e) => e.name);
        return `[${p.title}](docs/${p.slug}.md): ${p.summary} (\`${p.package}\`${names.length ? `: ${names.join(', ')}` : ''})`;
      }),
    ),
  ].join('\n\n') + '\n';

// ---- commands ---------------------------------------------------------------

const pages = contents().map((content) => ({ ...content, api: packageApi(content), cutOff: [...cutOff] }));

const outputs = new Map([
  [SPECIMENS, JSON.stringify(Object.fromEntries(pages.flatMap((p) => p.specimens.map((name) => [name, p.slug]))), null, 2) + '\n'],
  [GENERATED, JSON.stringify(Object.fromEntries(pages.map((p) => [p.slug, p.api])), null, 2) + '\n'],
  ...pages.map((p) => [`packages/${p.package}/docs/${p.slug}.md`, markdown(p, pages)]),
  ['packages/eva-daisyui/docs/getting-started.md', guideMarkdown()],
  ['packages/eva-daisyui/docs/class-names.md', classNamesMarkdown(CLASSES.data, (part) => part.package === 'eva-daisyui')],
  [CLASS_DATA, JSON.stringify(CLASSES.data, null, 2) + '\n'],
]);

/** Markdown in a package that no page generates any more. */
const orphans = () =>
  ['eva-daisyui', ...ADDONS].flatMap((pkg) => {
    const dir = join(ROOT, 'packages', pkg, 'docs');
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
      .map((file) => relative(ROOT, join(dir, file)))
      .filter((file) => !outputs.has(file));
  });

const put = (file, text) => {
  mkdirSync(dirname(join(ROOT, file)), { recursive: true });
  writeFileSync(join(ROOT, file), text);
};

if (command === 'write') {
  for (const file of orphans()) rmSync(join(ROOT, file));
  for (const [file, text] of outputs) put(file, text);
  console.log(`docs: wrote ${outputs.size} files`);
} else if (command === 'build') {
  rmSync(join(ROOT, 'demo-app/public/docs'), { recursive: true, force: true });
  // every page is in one directory here, so related pages all link
  for (const page of pages) put(`demo-app/public/docs/${page.slug}.md`, markdown(page, pages.map((p) => ({ ...p, package: page.package }))));
  put('demo-app/public/docs/getting-started.md', guideMarkdown());
  put('demo-app/public/docs/class-names.md', classNamesMarkdown(CLASSES.data));
  put('demo-app/public/llms.txt', llms(pages));
  console.log(`docs: built llms.txt and ${pages.length} markdown files`);
} else if (command === 'check') {
  const problems = [
    ...CLASSES.problems,
    ...withoutPage(pages).map((item) => `no page yet: ${item}`),
    ...pages.flatMap((p) => [...undescribed(p.slug, p.api), ...p.cutOff.map((what) => `${p.slug}: ${what}`)]),
  ];
  for (const [file, text] of outputs) {
    if (!existsSync(join(ROOT, file)) || read(file) !== text)
      problems.push(`stale: ${file} (run pnpm docs:write)`);
  }
  for (const file of orphans()) problems.push(`stale: ${file} has no page (run pnpm docs:write)`);
  if (problems.length) {
    console.error(problems.join('\n'));
    console.error(`docs: ${problems.length} problem(s)`);
    process.exit(1);
  }
  console.log('docs: ok');
} else {
  console.error('usage: node scripts/docs.mjs write|check|build [--root <dir>]');
  process.exit(2);
}
