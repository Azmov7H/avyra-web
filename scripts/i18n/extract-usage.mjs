#!/usr/bin/env node
/**
 * AR-011 — the key-usage gate.
 *
 * Two directions, and both matter:
 *
 *   1. EVERY REFERENCED KEY MUST EXIST in the English catalog. A typo in
 *      `t('acton.save')` is a runtime error in the page, not a build error;
 *      here it is a build error.
 *   2. EVERY CATALOG KEY MUST BE USED, or explicitly marked. A key nobody
 *      reads is a translation nobody paid for and nobody can see — and it is
 *      usually the residue of a rename.
 *
 * The scanner reads the translator bindings (`const t = useTranslations('ns')`)
 * and the key calls that go with them (`t('action.save')`). Keys that are
 * built at runtime (`t(\`card.${status}.title\`)`) cannot be checked
 * statically; they are reported as UNCHECKED, and the catalog key they point
 * at has to be marked `@unused` (or listed in the namespace's `@dynamic` list)
 * so the dead-key rule does not fire on it.
 *
 * Usage: node scripts/i18n/extract-usage.mjs
 * Exit:  0 when every reference resolves, 1 with every violation named.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.argv[2] ?? process.cwd();
const SRC_DIR = join(ROOT, 'src');
const MESSAGES_DIR = join(ROOT, 'messages');
const ROOT_LOCALE = 'en';

/** Every source file under `src`. */
function sourceFiles(dir) {
    const out = [];
    for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) out.push(...sourceFiles(full));
        else if (/\.(ts|tsx)$/.test(entry) && !entry.endsWith('.d.ts')) out.push(full);
    }
    return out;
}

function readCatalog(locale, namespace) {
    try {
        return JSON.parse(readFileSync(join(MESSAGES_DIR, locale, `${namespace}.json`), 'utf8'));
    } catch {
        return {};
    }
}

function flatten(value, prefix = '') {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        return { [prefix]: value };
    }
    const out = {};
    for (const [key, child] of Object.entries(value)) {
        if (prefix === '' && key.startsWith('@')) continue; // @unused / @dynamic
        Object.assign(out, flatten(child, prefix ? `${prefix}.${key}` : key));
    }
    return out;
}

function namespaces(locale) {
    try {
        return readdirSync(join(MESSAGES_DIR, locale))
            .filter((file) => file.endsWith('.json'))
            .map((file) => file.replace(/\.json$/, ''));
    } catch {
        return [];
    }
}

/**
 * The translator bindings of a file: `t` → the namespace it reads.
 *
 *   const t = useTranslations('common')
 *   const t = await getTranslations('common')
 *   const t = await getTranslations({ namespace: 'common' })
 *
 * AR-023: a translator can also arrive as a PARAMETER. The pricing copy is
 * read through one seam (`buildPricingCopy(t)`) that the server-rendered
 * marketing page and the client-rendered app surfaces share, and the seam
 * never calls a hook itself. The namespace is still statically known,
 * because the translator's TYPE carries it:
 *
 *   type PricingTranslator = ReturnType<typeof useTranslations<'pricing'>>
 *   function buildPricingCopy(t: PricingTranslator) { … }
 *
 * So the type aliases in a file are read first, and every parameter or
 * object field typed as one of them becomes a binding. A key inside the seam
 * is checked exactly like a key inside a component.
 */
function translatorBindings(source) {
    /**
     * Every (variable, namespace) pair in the file, not one per variable name.
     *
     * A file may bind `t` to different namespaces in different functions — the
     * collaboration hook reads the workspace catalog in four callbacks and the
     * projects catalog in a fifth. A Map keyed by the variable kept only the last
     * one, so every `t('collab.…')` in that file was checked against `projects`:
     * seven keys reported missing from a catalog they were never in, and twelve
     * live keys reported dead. Pairs, then, and the call is resolved against all
     * of them.
     */
    const bindings = [];
    const seen = new Set();
    const add = (variable, namespace) => {
        const id = `${variable}\u0000${namespace}`;
        if (seen.has(id)) return;
        seen.add(id);
        bindings.push([variable, namespace]);
    };

    const direct =
        /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:await\s+)?(?:useTranslations|getTranslations)\s*\(\s*(?:\{[^}]*namespace\s*:\s*)?['"]([^'"]+)['"]/g;
    for (const match of source.matchAll(direct)) {
        add(match[1], match[2]);
    }

    const aliases = new Map();
    const aliasPattern =
        /type\s+([A-Za-z_$][\w$]*)\s*=\s*ReturnType\s*<\s*typeof\s+useTranslations\s*<\s*['"]([^'"]+)['"]\s*>\s*>/g;
    for (const match of source.matchAll(aliasPattern)) {
        aliases.set(match[1], match[2]);
    }

    for (const [typeName, namespace] of aliases) {
        const typed = new RegExp(`([A-Za-z_$][\\w$]*)\\s*:\\s*${typeName}\\b`, 'g');
        for (const match of source.matchAll(typed)) {
            add(match[1], namespace);
        }
    }

    return bindings;
}

/** The keys a translator is called with: `t('a.b')`, `t.rich('a.b')`, … */
function keyCalls(source, variable) {
    const keys = [];
    const dynamic = [];
    const pattern = new RegExp(
        `\\b${variable}(?:\\.rich|\\.has|\\.raw)?\\s*\\(\\s*(['"\`])((?:\\\\.|(?!\\1).)*)\\1`,
        'g'
    );
    for (const match of source.matchAll(pattern)) {
        const key = match[2];
        if (key.includes('${')) dynamic.push(key);
        else keys.push(key);
    }
    // A key chosen by a conditional inside the call: `t(ok ? 'a.b' : 'a.c')`.
    //
    // The pattern above needs a quote straight after the parenthesis, so both arms of a ternary
    // were invisible and the keys read as dead. Only strings that follow a `?` or a `:` inside the
    // call's own argument are taken, so a string that is merely passed along is not mistaken for
    // a key.
    const call = new RegExp(`\\b${variable}(?:\\.rich|\\.has|\\.raw)?\\s*\\(`, 'g');
    for (const match of source.matchAll(call)) {
        let depth = 0;
        let index = match.index + match[0].length - 1;
        const start = index;
        for (; index < source.length; index += 1) {
            if (source[index] === '(') depth += 1;
            else if (source[index] === ')') {
                depth -= 1;
                if (depth === 0) break;
            }
        }
        const argument = source.slice(start, index + 1);
        if (!argument.includes('?')) continue;
        for (const arm of argument.matchAll(/[?:]\s*(['"])((?:[a-z][\w]*)\.[\w.$-]+)\1/g)) {
            keys.push(arm[2]);
        }
    }
    return { keys, dynamic };
}

/**
 * Keys that must stay visible whatever the rules learn.
 *
 * Each has no reader today. A rule broad enough to swallow one of them would turn the gate green by
 * hiding evidence, so the script fails on that rather than on the key: the four stay problems until
 * they are traced, and a future exemption that reaches them is reported as too broad.
 */
const MUST_STAY_VISIBLE = [
    'advertisements.composition.scriptRequired',
    'advertisements.render.failed',
    'advertisements.render.startError',
    'settings.security.deleteAccount.reauthRequired',
];

const problems = [];
const warnings = [];
const usage = new Map(); // namespace → Set of used keys
const dynamicCalls = [];
/** namespace → the literal prefixes a key can be reached by through a template literal. */
const dynamicPrefixes = new Map();
/** Keys a function returns as a literal. Catalog keys are namespace-relative, and so is the literal. */
const returnedKeys = new Set();
/** The prefixes a function returns as a template. */
const returnedPrefixes = new Set();

for (const file of sourceFiles(SRC_DIR)) {
    const source = readFileSync(file, 'utf8');
    const bindings = translatorBindings(source);

    /** variable → every namespace it is bound to in this file. */
    const byVariable = new Map();
    for (const [variable, namespace] of bindings) {
        if (!byVariable.has(variable)) byVariable.set(variable, []);
        if (!byVariable.get(variable).includes(namespace)) byVariable.get(variable).push(namespace);
    }

    // A key built by a function and passed to t() somewhere else: `return 'render.failureAction.retry'`
    // or `return \`render.failureReason.${known}\``. The call site sees only a variable, so the
    // reference has to be found where the key is made. Only a returned key-shaped literal counts -
    // a string that merely looks like one is not a reference.
    for (const statement of source.matchAll(/\breturn\b([^;]*);/g)) {
        const expression = statement[1];
        for (const template of expression.matchAll(/`([^`]*)`/g)) {
            const text = template[1];
            const dollar = text.indexOf('${');
            if (dollar >= 0) {
                const prefix = text.slice(0, dollar);
                if (prefix.includes('.')) returnedPrefixes.add(prefix);
            } else if (/^[a-z][\w]*\.[\w.$-]+$/.test(text)) {
                returnedKeys.add(text);
            }
        }
        for (const literal of expression.matchAll(/(['"])((?:[a-z][\w]*)\.[\w.$-]+)\1/g)) {
            returnedKeys.add(literal[2]);
        }
    }

    for (const [variable, namespaces] of byVariable) {
        const { keys, dynamic } = keyCalls(source, variable);
        const catalogs = namespaces.map((namespace) => ({
            namespace,
            catalog: flatten(readCatalog(ROOT_LOCALE, namespace)),
        }));

        for (const key of keys) {
            const owners = catalogs.filter(({ catalog }) => key in catalog);
            if (owners.length === 0) {
                problems.push(
                    `${relative(ROOT, file)}: t('${key}') is not in the ${namespaces
                        .map((namespace) => `"${namespace}"`)
                        .join(' or ')} catalog`
                );
            }
            for (const { namespace } of owners.length ? owners : catalogs) {
                if (!usage.has(namespace)) usage.set(namespace, new Set());
                usage.get(namespace).add(key);
            }
        }
        for (const key of dynamic) {
            for (const namespace of namespaces) {
                dynamicCalls.push({ file: relative(ROOT, file), namespace, key });
                // The literal part before the substitution is the prefix a key must start with to
                // be reachable through this call: `render.failureReason.${code}` reaches
                // `render.failureReason.ANYTHING`. Recorded per namespace so the dead-key rule can
                // tell "reached dynamically" from "reached by nobody".
                const prefix = key.slice(0, key.indexOf('${'));
                if (prefix.includes('.')) {
                    if (!dynamicPrefixes.has(namespace)) dynamicPrefixes.set(namespace, new Set());
                    dynamicPrefixes.get(namespace).add(prefix);
                }
            }
        }
    }
}

// The dead-key rule: every key in the English catalog is used or marked.
for (const namespace of namespaces(ROOT_LOCALE)) {
    const raw = readCatalog(ROOT_LOCALE, namespace);
    const marked = new Set(raw['@unused'] ?? []);
    const dynamicMarked = new Set(raw['@dynamic'] ?? []);
    const catalog = flatten(raw);
    const used = usage.get(namespace) ?? new Set();

    const prefixes = dynamicPrefixes.get(namespace) ?? new Set();
    for (const key of Object.keys(catalog)) {
        if (used.has(key) || marked.has(key)) continue;
        if (returnedKeys.has(key)) continue;
        const returnedPrefix = [...returnedPrefixes].find((candidate) => key.startsWith(candidate));
        if (returnedPrefix) {
            warnings.push(
                `${namespace}.${key} is reached through a key a function returns ("${returnedPrefix}\${…}") — it cannot be checked statically`
            );
            continue;
        }
        const prefix = [...prefixes].find((candidate) => key.startsWith(candidate));
        if (prefix) {
            warnings.push(
                `${namespace}.${key} is reached through the dynamic key "${prefix}\${…}" — it cannot be checked statically`
            );
            continue;
        }
        if (dynamicMarked.has(key)) {
            warnings.push(
                `${namespace}.${key} is only reachable through a dynamic key — list it under "@dynamic"`
            );
            continue;
        }
        problems.push(
            `${namespace}.${key} is in the catalog but never used — reference it or mark it "@unused"`
        );
    }
}

for (const call of dynamicCalls) {
    warnings.push(
        `${call.file}: a dynamic key is built for "${call.namespace}" (${call.key}) — it cannot be checked`
    );
}

// The guard on the rules themselves. A key with no reader that stops being reported means a rule
// above reached it, and a rule that reaches it would reach dead keys in general.
for (const guarded of MUST_STAY_VISIBLE) {
    const namespace = guarded.split('.')[0];
    const key = guarded.slice(namespace.length + 1);
    if (!(key in flatten(readCatalog(ROOT_LOCALE, namespace)))) continue;
    if (!problems.some((problem) => problem.startsWith(`${guarded} `))) {
        problems.push(
            `${guarded} is in the catalog, has no reader, and a rule has exempted it — that rule is too broad`
        );
    }
}

if (problems.length > 0) {
    console.error(`\n✗ i18n usage: ${problems.length} problem(s)\n`);
    for (const problem of problems) console.error(`  ${problem}`);
    console.error('');
    process.exit(1);
}

console.log(`✓ i18n usage: every referenced key exists and every catalog key is used`);
if (warnings.length > 0) {
    console.log(`  (${warnings.length} note(s))`);
    for (const warning of warnings) console.log(`  · ${warning}`);
}
