import { clean } from './markdown.mjs';
import { parse, usage } from './options.mjs';
import { render } from './render.mjs';
import { cut, line, matcher, search } from './search.mjs';
import { base, folder, site, topic, valid } from './site.mjs';

const OK = 0;
const USAGE = 2;
const NONE = 16;

function worse(a, b) {
  if (a === USAGE || b === USAGE) return USAGE;
  return a === NONE || b === NONE ? NONE : OK;
}

function width(env, io) {
  const manwidth = String(env.MANWIDTH ?? '').trim();
  if (/^\d+$/.test(manwidth) && Number(manwidth) > 0) return Number(manwidth);
  if (io.tty && Number.isInteger(io.columns) && io.columns > 0) return io.columns;
  return 80;
}

function sections(text) {
  return text.split(/[:,]/).filter(Boolean);
}

const sectionName = /^[0-9][A-Za-z]*$/;

async function show(text, ctx) {
  const { io, env, values } = ctx;
  if (!io.tty) {
    await io.out(text);
    return OK;
  }
  let pager = values.pager ?? env.MANPAGER ?? env.PAGER;
  if (pager === undefined) pager = (await io.which('less')) ? 'less -R' : '';
  if (pager.trim() === '') {
    await io.out(text);
    return OK;
  }
  return io.page(pager, text);
}

function choose(kind, flags) {
  if (flags.regex) return 'regex';
  if (flags.wildcard) return 'wildcard';
  if (flags.exact || kind === 'whatis') return 'exact';
  return 'regex';
}

async function compile(kind, ctx, flags, operands) {
  const mode = choose(kind, flags);
  const matchers = [];
  for (const keyword of operands) {
    try {
      matchers.push(matcher(kind, mode, keyword));
    } catch {
      await ctx.io.err(`${ctx.name}: ${keyword}: invalid regular expression\n`);
      return undefined;
    }
  }
  return matchers;
}

const phrase = (text) => text.trim().split(/\s+/).join(' ');

function questions(kind, flags, operands, local, all) {
  if (kind !== 'apropos' || flags.offline || flags.regex || flags.wildcard || flags.exact)
    return [];
  const several = (keyword) => phrase(keyword).includes(' ');
  if (all) {
    const query = phrase(operands.join(' '));
    return query && (local.found.length === 0 || operands.some(several)) ? [{ query, of: [] }] : [];
  }
  const out = [];
  operands.forEach((keyword, n) => {
    const query = phrase(keyword);
    if (!query || (local.hits[n] && !several(keyword))) return;
    const same = out.find((asked) => asked.query === query);
    if (same) same.of.push(n);
    else out.push({ query, of: [n] });
  });
  return out;
}

function keep(map, id, item) {
  if (!(map.get(id)?.score >= item.score)) map.set(id, { ...map.get(id), ...item });
}

function gather(ctx, found, reply, of) {
  for (const hit of reply.hits) {
    const name = topic(hit.path);
    const entry = name === undefined ? undefined : found.known.get(name);
    if (entry || ctx.flags.site) for (const n of of) found.answered.add(n);
    if (entry && !found.shown.has(name)) keep(found.pages, name, { entry, score: hit.score });
    else if (!entry && ctx.flags.site) keep(found.others, hit.path, hit);
  }
}

async function consult(ctx, asked, entries, local) {
  const found = {
    known: new Map(entries.map((entry) => [entry.topic, entry])),
    shown: new Set(local.found.map((entry) => entry.topic)),
    pages: new Map(),
    others: new Map(),
    answered: new Set(),
  };
  let note;
  let offline = false;
  for (const { query, of } of asked) {
    const reply = await ctx.site.ask(query, { offline });
    note ??= reply.note;
    gather(ctx, found, reply, of);
    if (reply.stop) break;
    if (reply.down) offline = true;
  }
  if (note) await ctx.io.err(`${note}\n`);
  const order = (a, b) => b.score - a.score;
  return {
    lines: [
      ...[...found.pages.values()].sort(order).map(({ entry }) => line(entry)),
      ...[...found.others.values()]
        .sort(order)
        .map((hit) => `${ctx.site.root}${hit.path}${hit.title ? ` - ${hit.title}` : ''}`),
    ],
    answered: found.answered,
  };
}

async function keywords(kind, ctx, parsed) {
  const { io } = ctx;
  const { flags, values, operands } = parsed;
  if (operands.length === 0) {
    await io.err(`${kind} what?\n`);
    return USAGE;
  }
  const matchers = await compile(kind, ctx, flags, operands);
  if (!matchers) return USAGE;
  const all = Boolean(flags.and);
  const nothing = async () => {
    if (all) await io.err(`${operands.join(' ')}: nothing appropriate.\n`);
    else for (const keyword of operands) await io.err(`${keyword}: nothing appropriate.\n`);
    return NONE;
  };
  if (values.sections !== undefined && !sections(values.sections).includes('1')) return nothing();
  const index = await ctx.site.index({ offline: Boolean(flags.offline) });
  if (index.note) await io.err(`${index.note}\n`);
  if (index.error) {
    await io.err(`${index.error}\n`);
    return USAGE;
  }
  const local = search(index.entries, matchers, all);
  const asked = questions(kind, flags, operands, local, all);
  const extra = asked.length ? await consult(ctx, asked, index.entries, local) : undefined;
  const columns = width(ctx.env, io);
  const long = flags.long || !io.tty;
  let out = '';
  for (const text of [...local.found.map(line), ...(extra?.lines ?? [])]) {
    const shown = clean(text);
    out += `${long ? shown : cut(shown, columns)}\n`;
  }
  if (out) await io.out(out);
  if (all) return local.found.length === 0 && !extra?.lines.length ? nothing() : OK;
  let code = OK;
  for (const [n, keyword] of operands.entries()) {
    if (!local.hits[n] && !extra?.answered.has(n)) {
      await io.err(`${keyword}: nothing appropriate.\n`);
      code = NONE;
    }
  }
  return code;
}

function title(file) {
  if (file === '-') return 'stdin';
  const leaf = file.split(/[/\\]/).pop() || file;
  return clean(leaf.replace(/\.(md|markdown)$/i, '')) || 'stdin';
}

async function local(ctx, files) {
  const { io, name } = ctx;
  let code = OK;
  for (const file of files) {
    let text;
    try {
      text = await io.read(file);
    } catch (error) {
      await io.err(`${name}: ${clean(file)}: ${error.message}\n`);
      code = worse(code, USAGE);
      continue;
    }
    const page = render(text, { topic: title(file), width: ctx.width, styled: ctx.styled });
    const shown = await show(page, ctx);
    if (shown !== OK) return worse(code, shown);
  }
  return code;
}

async function fallback(ctx, topic) {
  const { io, flags } = ctx;
  if (!io.help || flags.where || !valid(topic) || !(await io.which(topic))) return undefined;
  await io.err(`No manual entry for ${topic}; showing ${topic} --help\n`);
  return show(await io.help(topic), ctx);
}

async function entry(ctx, operand, given) {
  const { io, flags } = ctx;
  const suffix = /^(.+)\(([0-9][A-Za-z]*)\)$/.exec(operand);
  const [topic, section] = suffix ? [suffix[1], suffix[2]] : [operand, given];
  const none = `No manual entry for ${clean(topic)}${section === undefined ? '' : ` in section ${clean(section)}`}\n`;
  if (section !== undefined && !sections(section).includes('1')) {
    await io.err(none);
    return { code: NONE };
  }
  const wanted = flags.match ? topic : topic.toLowerCase();
  const found = await ctx.site.page(wanted);
  if (found.note) await io.err(`${found.note}\n`);
  if (found.status === 'error') {
    await io.err(`${found.message}\n`);
    return { code: USAGE };
  }
  if (found.status === 'missing') {
    const helped = await fallback(ctx, topic);
    if (helped === undefined) await io.err(none);
    return helped === undefined ? { code: NONE } : { code: helped, stop: helped !== OK };
  }
  if (flags.where) {
    await io.out(`${ctx.site.address(wanted)}\n`);
    return { code: OK };
  }
  const page = render(found.body, { topic: wanted, width: ctx.width, styled: ctx.styled });
  const paged = await show(page, ctx);
  return { code: paged, stop: paged !== OK };
}

async function pages(ctx, parsed) {
  let operands = parsed.operands;
  let given = ctx.values.sections;
  if (given === undefined && operands.length >= 2 && sectionName.test(operands[0])) {
    given = operands[0];
    operands = operands.slice(1);
  }
  let code = OK;
  for (const operand of operands) {
    const result = await entry(ctx, operand, given);
    code = worse(code, result.code);
    if (result.stop) break;
  }
  return code;
}

export async function run({ kind = 'man', name, argv, env, io }) {
  const parsed = parse(kind, argv);
  if (parsed.error) {
    await io.err(`${name}: ${parsed.error}\n${parsed.usage ? usage(kind, name) : ''}`);
    return USAGE;
  }
  if (parsed.help) {
    await io.out(usage(kind, name));
    return OK;
  }
  if (parsed.version) {
    await io.out(`${io.version}\n`);
    return OK;
  }
  if (parsed.flags.upgrade) return io.upgrade();
  const url = base(env);
  const ctx = {
    io,
    env,
    name,
    flags: parsed.flags,
    values: parsed.values,
    width: width(env, io),
    styled: Boolean(io.tty) && !env.NO_COLOR,
    site: site({
      url,
      store: io.store(folder(url)),
      fetch: io.fetch,
      now: io.now,
      name,
      timeout: io.timeout,
      plain: io.plain,
    }),
  };
  if (kind !== 'man') return keywords(kind, ctx, parsed);
  if (parsed.flags.apropos) return keywords('apropos', ctx, parsed);
  if (parsed.flags.whatis) return keywords('whatis', ctx, parsed);
  if (parsed.operands.length === 0) {
    await io.err("What manual page do you want?\nFor example, try 'man man'.\n");
    return USAGE;
  }
  if (parsed.flags.local) return local(ctx, parsed.operands);
  return pages(ctx, parsed);
}
