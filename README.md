# slicc-man

`man`, `apropos` and `whatis` for [SLICC](https://github.com/ai-ecoverse/slicc), and `scman` for SLICC, macOS, Linux and Windows. They show the manual pages that [www.sliccy.com/man](https://www.sliccy.com/man) already publishes, rendered as man pages in your terminal, and keep a copy so they still work offline.

SLICC's shell has no man-db, groff or mandoc, and its pages live on the website as Markdown. slicc-man renders that Markdown itself, so it needs nothing on the host but Node (and inside SLICC, not even that). In SLICC you get the usual `man`, `apropos` and `whatis`; on your own machine you get `scman`, so your host's `man` is never shadowed.

## Install

In SLICC:

```sh
pnpm add -g @ai-ecoverse/slicc-man
```

That puts `man`, `apropos`, `whatis` and `scman` in `/usr/bin`. They are one ES module run by the kernel's [JS ABI](https://github.com/ai-ecoverse/slicc-kernel#js-programs), and need slicc-kernel 1.91.0 or later.

On macOS and Linux:

```sh
curl -fsSL https://get.sliccy.ai/man | sh
```

On Windows, in PowerShell:

```powershell
irm https://get.sliccy.ai/man.ps1 | iex
```

The installer puts `scman` in `~/.local/bin` (on Windows `%LOCALAPPDATA%\slicc-man\bin`, added to your `PATH`), and downloads Node 24 or later when none is on `PATH`. Every download is checked against its checksum. To pick a version or a directory, pass options after `sh -s --` (`curl -fsSL https://get.sliccy.ai/man | sh -s -- --version 1.2.0 --dir ~/bin`), or in PowerShell through a script block (`& ([scriptblock]::Create((irm https://get.sliccy.ai/man.ps1))) -Version 1.2.0`). The same `install.sh` and `install.ps1` are attached to every GitHub release (`curl -fsSL https://github.com/ai-ecoverse/slicc-man/releases/latest/download/install.sh | sh`). [The installer](#the-installer) has the details.

With Node 24 or later, npm works too: `npm install -g @ai-ecoverse/slicc-man`, or without installing, `npx -p @ai-ecoverse/slicc-man scman tree`. The package's `bin` has only `scman`.

## Usage

```sh
scman tree
scman -k "install a package"
scman -f tree
scman -w tree
scman -l notes.md
scman --upgrade
```

In order: show the `tree` page, search for pages about installing a package, print `tree`'s one-line description, print the page's URL, render a local Markdown file as a page, and update `scman` in place. In SLICC, `man`, `apropos` and `whatis` do the same, and `scman` is `man` under another name.

- **Pages.** A topic's page is `https://www.sliccy.com/man/<topic>.md`, the topics are the `/man/*` entries of the site's [`sitemap.xml`](https://www.sliccy.com/sitemap.xml), and a page's description is its first paragraph. Every page is in section 1.
- **Searching.** `apropos` matches topics and descriptions as regular expressions, then asks the site's search, so a question in plain words finds pages that don't contain those words. `--site` also lists the site's other pages; `--local` uses no network at all.
- **Offline.** Pages, the sitemap and the index are cached for 4 hours and revalidated after that. When the site can't be reached, the cached copy is shown, however old, with a note on stderr.
- **Output.** On a terminal, pages are bold and underlined and go through `less -R` (or `MANPAGER`, `PAGER`, `-P`); through a pipe they are plain text. `MANWIDTH` sets the width and `NO_COLOR` turns off the escapes.
- **Missing pages.** In SLICC, a command without a page shows its `--help` instead, since many of seven's commands have no page yet.

`man`'s options and exit codes are man-db's where they can be; the [reference](#reference) below lists them all.

## What it guarantees

- On a host, only `scman` is installed; the host's `man`, `apropos` and `whatis` are left alone.
- A topic never escapes the page URL or the cache directory: a name that isn't a page name fetches nothing.
- Nothing from a page, a search answer or a `--help` reaches the terminal as a control sequence, and nothing from them is run.
- The only programs slicc-man starts are the pager (through `/bin/sh`, or `cmd.exe` on Windows), `<topic> --help` (in SLICC, for a missing page) and, on `--upgrade`, the release's installer.
- It talks only to www.sliccy.com (or `SLICC_MAN_URL`), and for installs to GitHub releases and nodejs.org, honouring `HTTPS_PROXY`, `HTTP_PROXY` and `NO_PROXY`.
- The installer refuses a download whose checksum doesn't match before unpacking it, never leaves a half-installed version, never changes PowerShell's execution policy, and prints how to undo the `PATH` change it makes on Windows.

## Related

- [slicc-kernel](https://github.com/ai-ecoverse/slicc-kernel#js-programs): runs the SLICC commands, and [headless in Node](https://github.com/ai-ecoverse/slicc-kernel#headless-in-node-for-tests) for the tests.
- [slicc-open](https://github.com/ai-ecoverse/slicc-open#the-installer): the installer contract that slicc-open, [slicc-capture](https://github.com/ai-ecoverse/slicc-capture), [slicc-audio](https://github.com/ai-ecoverse/slicc-audio) and slicc-man share.
- [sliccy-ai](https://github.com/ai-ecoverse/sliccy-ai#how-it-works): serves the `get.sliccy.ai` installer URLs.
- [slicc-website](https://github.com/ai-ecoverse/slicc-website): the site whose pages slicc-man shows.
- [slicc-shared-web](https://github.com/ai-ecoverse/slicc-shared-web#pipeline): the lint, test, review and release pipeline.

## Reference

This part is the contract the code and tests follow: every option, message, exit code and file.

### The installer

slicc-man's `install.sh`, `install.ps1`, `scripts/assets.mjs` and `host/upgrade.mjs` are slicc-open's, and follow [the installer contract](https://github.com/ai-ecoverse/slicc-open#the-installer) that slicc-open, slicc-capture, slicc-audio and slicc-man share: its release assets, options and exit codes, Node download, mirrors, files and launchers. For slicc-man, its `<pkg>` is `slicc-man`, `<cmd>` is `scman` and `<CMD>` is `SCMAN`, so:

- the release assets are `slicc-man-<version>.tgz`, `install.sh`, `install.ps1` and `SHA256SUMS`;
- the versions live in `<data>/<version>`, where `<data>` is `${XDG_DATA_HOME:-~/.local/share}/slicc-man`, or `%LOCALAPPDATA%\slicc-man` on Windows, and the entry script is `<data>/<version>/host/scman.mjs`;
- the launchers are `scman` on macOS and Linux, and `scman.ps1` and `scman.cmd` on Windows, in `~/.local/bin` or `%LOCALAPPDATA%\slicc-man\bin` unless `--dir` (`-Dir`) says otherwise, and they set `SCMAN_INSTALL_DIR` and `NODE_USE_ENV_PROXY=1`;
- after writing them, the installer requires `scman --version` to print the version it installed, alone (`1.2.0`) or as `scman 1.2.0` from older releases, then prints `scman <version> installed to <launcher>` to stdout.

`NODE_USE_ENV_PROXY=1` makes Node's `fetch` honour `HTTPS_PROXY`, `HTTP_PROXY` and `NO_PROXY` for pages, the sitemap, the site search and `--upgrade`. slicc-man has no `dependencies`, so its install never runs npm or needs the network after the downloads. As PowerShell reads an unquoted `a,b` as an array, `scman https://x/?a=1,2` reaches `scman` as two arguments; quote any argument with a comma in it (`scman 'https://x/?a=1,2'`). On Windows the installer's `PATH` note ends with the command that undoes it, `To undo: [Environment]::SetEnvironmentVariable('Path', …, 'User')`. The launchers only start `node.exe`, but unlike slicc-open's command, `scman` itself runs `cmd.exe` on Windows, for the pager (see [Rendering](#rendering)).

### man

```
man [options] [section] topic...
```

`man tree` shows the tree page; with several topics, each in turn. A topic is looked up in lower case, and `topic(1)` is `1 topic`. When the first of two or more operands is a section name (a digit, or a digit and letters, as `3p`), it is the section. Every page is in section 1: a page asked for in any other section prints `No manual entry for <topic> in section <n>` to stderr (with `-s`, the list as given). A topic that isn't a page name (empty, starting with `.`, or with anything but letters, digits, `.`, `_`, `+` and `-`) has no page, and nothing is fetched for it.

| option | does |
| --- | --- |
| `-s <list>`, `--sections=<list>` | the sections to look in, separated by `:` or `,` |
| `-k`, `--apropos` | `apropos` with the operands as keywords |
| `-f`, `--whatis` | `whatis` with the operands as topics |
| `-a`, `--all` | show every matching page; there is only ever one, so it changes nothing |
| `-w`, `--where`, `--path`, `--location` | print the page's URL, `https://www.sliccy.com/man/<topic>.md`, instead of showing it |
| `-P <pager>`, `--pager=<pager>` | the pager (see [Rendering](#rendering)) |
| `-l`, `--local-file` | render the operands, local Markdown files (`-` for stdin), as pages, named by the file without `.md`, or `stdin` |
| `-i`, `--ignore-case` | the default |
| `-I`, `--match-case` | look the topic up as typed, not in lower case |
| `--nh`, `--no-hyphenation`, `--nj`, `--no-justification` | accepted; the renderer neither hyphenates nor justifies |
| `-h`, `--help` | the usage to stdout, exit 0 |
| `-V`, `--version` | the version alone (`1.2.0`) to stdout, exit 0; every host command takes it, and the installer runs the launcher with it |
| `--upgrade` | see [`--upgrade`](#--upgrade) |

Short options may be grouped (`-aw`). A value may be attached (`-s1`, `-Pcat`, `--pager=cat`) or be the next argument; options may come after the operands, and `--` ends them. Of `-k` and `-f` the last one counts, and so for `-i` and `-I`. With `-k` or `-f`, the operands are matched with `apropos`'s and `whatis`'s defaults, and of the other options only `-s` counts. `man` with no topic prints `What manual page do you want?` and `For example, try 'man man'.` to stderr and exits 2.

### apropos and whatis

```
apropos [options] keyword...
whatis [options] topic...
```

`apropos` searches the topics and descriptions, `whatis` the topics only. Each match is a line like man-db's: the topic and ` (1)` padded to 20 columns, ` - `, and the description, as in `tree (1)             - List contents of directories in a tree-like format.` Matches are case-insensitive and come in the sitemap's order, each once; `apropos` then adds what the [site search](#the-site-search) finds.

| option | `apropos` | `whatis` |
| --- | --- | --- |
| none | each keyword is a regular expression (JavaScript syntax) matched anywhere in a topic or description | each topic must be a page name exactly |
| `-r`, `--regex` | the default | the topic is a regular expression matched anywhere in a page name |
| `-w`, `--wildcard` | each keyword is a shell wildcard (`*`, `?`, `[…]`) matched against a whole topic or a whole word of a description | the topic is a wildcard matched against a whole page name |
| `-e`, `--exact` | each keyword must be a whole topic or a whole word of a description | the default |
| `-a`, `--and` | a page must match every keyword, not any one | not taken |
| `-l`, `--long` | don't cut lines to the terminal width | the same |
| `-s <list>`, `--sections=<list>` | only those sections; without 1, nothing matches | the same |
| `--site` | also list the [site search](#the-site-search)'s hits that aren't man pages | not taken |
| `--local` | use no network at all: the index comes from the cache, however old, and the site search isn't asked | not taken |
| `-h`, `-V`, `--upgrade` | as for `man` | the same |

On a terminal, a line wider than the width (see [Rendering](#rendering)) is cut and ends in `...`; through a pipe it is whole. A keyword with no match prints `<keyword>: nothing appropriate.` to stderr; with `-a`, that is printed for the keywords together when no page matches them all. A regular expression that doesn't parse is a usage error, `<cmd>: <keyword>: invalid regular expression`. With no keyword, `apropos` prints `apropos what?` (`whatis`: `whatis what?`) to stderr and exits 2, as do `man -k` and `man -f`.

`--site` and `--local` are `apropos`'s only, and long only: `-l` is already `--long`, and `man`'s `-l` is `--local-file`, which man-db also takes abbreviated as `--local`. So `man -k` and `scman -k` always search the default way, and `man -k --local` is an unknown option. With `--local` and nothing cached, `apropos` prints `apropos: <base>/sitemap.xml: offline` and exits 2. `--local` wins over `--site`.

#### The site search

`apropos` (and `man -k`) also asks www.sliccy.com's [Search for Agents](https://developers.cloudflare.com/ai-search/how-to/search-for-agents/) endpoint, so `apropos "install a package"` finds pages whose topic and description don't have those words. The local match stays exactly as it is; the site search only adds to it.

- **When:** for a keyword of more than one word (split on whitespace), and for a one-word keyword that matched nothing locally. Never with an explicit `-r`, `-w` or `-e` (the default, a regular expression, is asked), with `-s` that leaves out section 1, with `--local`, or for `whatis` and `man -f`.
- **The query:** each such keyword is its own query, with its whitespace collapsed to single spaces, asked once however often it is given, one after another in the order given. With `-a`, the keywords joined by spaces are one query, asked when no page matches them all locally or a keyword has more than one word. An empty query isn't asked.
- **The request:** a plain `GET <base>/.well-known/search?q=<query, URL-encoded>`, with the pages' base (`SLICC_MAN_URL`, by default `https://www.sliccy.com`), the same 30-second timeout, and no headers of its own (no `If-Modified-Since`), so a browser sends it as a simple CORS request.
- **The answer:** Markdown: `# Search results`, then per hit a `## <url> (score: <n>)` heading followed by that page's content, split on those headings only (a page's own `##` headings are content). `No results found.` is an answer with no hits. A hit counts by its URL's path, whatever its host; its title is the `title:` of the content's front matter, else its first `#` heading, as plain text.
- **What is shown:** a hit whose path is `/man/<topic>` (or `/man/<topic>.md`) for a topic of the index is a man page, printed once as a normal line with the index's description, and not at all when the local match printed it. These come after the local matches, highest score first, a page found by several queries counting with its best score (ties in the order first found). With `--site`, the other hits follow, once per path, as `<base><path> - <title>` (or `<base><path>` without a title), with the base `apropos` asked, not the hit's host. Nothing from the answer is run, and its control characters are dropped like a page's.
- **Exit codes:** a keyword whose query found a man page (with `--site`, any hit) doesn't count as matching nothing, so `apropos` exits 0 when every keyword has a local match or a hit, and 16 with `<keyword>: nothing appropriate.` for the others; with `-a`, it exits 0 when anything at all is printed.
- **Failures:** the search never makes `apropos` fail. A `404` or `410` (the feature is off) is silent, and no more queries are asked. A `503` (the index is still being built), another error status, a body that isn't search results, a network error or a timeout print one line however many queries failed, `<cmd>: site search: <reason>` (`HTTP 503`, `unreadable answer`, `timed out`). After a network error or a timeout, even one answered from a stale cached copy, no more requests are made: the remaining queries are answered from their cached copies, however old, and without one find nothing, silently.
- **The cache:** each answer is kept as its hits (path, score and title) in the site's cache directory, as `search-<SHA-256 of the query, in hex>.json`, so no query can name a file outside it, under a page's freshness rules; the endpoint sends no `Cache-Control` or `Last-Modified`, so an answer is fresh for 4 hours. A failure is never cached, a `404` drops a cached answer, and when the search fails, a cached answer is used however old, after `<cmd>: site search: <reason>; showing the copy cached <date>`.

`apropos` doesn't retry a question with fewer words when it finds nothing.

### Not supported

These man-db options can't work here. They print `<cmd>: <option>: not supported` to stderr and exit 2, before anything is fetched:

- **man:** `-t`/`--troff`, `-T`/`--troff-device`, `-H`/`--html`, `-X`/`--gxditview`, `-Z`/`--ditroff`, `-M`/`--manpath`, `-m`/`--systems`, `-L`/`--locale`, `-C`/`--config-file`, `-d`/`--debug`, `-D`/`--default`, `-W`/`--where-cat`, `-c`/`--catman`, `-u`/`--update`, `-e`/`--extension`, `-p`/`--preprocessor`, `-R`/`--recode`, `-E`/`--encoding`, `-K`/`--global-apropos`, `-r`/`--prompt`, `--regex`, `--wildcard`, `--names-only`, `--no-subpages`.
- **apropos, whatis:** `-M`/`--manpath`, `-m`/`--systems`, `-L`/`--locale`, `-C`/`--config-file`, `-d`/`--debug`, `-v`/`--verbose`.

Any other option, or an option without its value, prints `<cmd>: unknown option: <option>` (or `<cmd>: <option>: needs a value`) and the usage to stderr, and exits 2. So does `--upgrade` with anything else, as `<cmd>: --upgrade takes no other arguments`.

### Exit codes

| code | means |
| --- | --- |
| 0 | done |
| 1 | `--upgrade` on a host, when the installer fails |
| 2 | a usage error (`man` with no topic included), an option that isn't supported, or an operational error: the site unreachable with nothing cached, a pager that can't be run, a file `-l` can't read |
| 16 | at least one topic has no page, or one keyword matched nothing, locally or through the [site search](#the-site-search) (which never causes a 2) |

`man nope` prints `No manual entry for nope` to stderr and exits 16, still showing the other topics. `-w` exits 16 for a topic with no page too, printing the others' URLs.

### Rendering

A page is turned from Markdown into a man page:

- **Header:** `TOPIC(1)`, `SLICC Manual` centred, `TOPIC(1)`, then a blank line.
- **NAME:** the first paragraph becomes `topic - description`, under `NAME`.
- **Sections:** a `##` heading is a section heading in capitals at the left margin (`## See Also` becomes `SEE ALSO`), a `###` a subheading indented 3 columns. The body is indented 7 columns and wrapped at the width.
- **Text:** `**strong**` and `` `code` `` are bold, `*emphasis*` and `_emphasis_` underlined. A link shows its text only, an image its alt text. Lists keep their marker, with the item's lines hanging after it. Code blocks and tables are kept line for line, indented and never wrapped.
- **Escapes:** a backslash before ASCII punctuation is dropped, as Markdown does, which undoes the site's `\[`, `\<` and `\--`; inside code it stays.
- **Metadata:** the trailing table whose first row is `Metadata` is dropped.
- **Control characters:** none from a page reaches the terminal; they are dropped, except tabs, which become spaces.

The width is `MANWIDTH` when it is a positive number, else the terminal's width when stdout is a terminal, else 80.

When stdout is a terminal, bold and underline are ANSI escapes (`ESC[1m`, `ESC[4m`), unless `NO_COLOR` is set and not empty, and the page goes through a pager: `-P`, else `MANPAGER`, else `PAGER`, else `less -R` when `less` is on `PATH` (on Windows, `less` with an extension from `PATHEXT`, by default `.COM`, `.EXE`, `.BAT` or `.CMD`), else straight to stdout. The pager is a command line run by the shell, `/bin/sh -c`, or on Windows `%COMSPEC% /d /s /c "<pager> & if errorlevel 9009 if not errorlevel 9010 exit 9009"` (the exit code of `cmd /c` alone doesn't say it couldn't find the command), with the page on its stdin; an empty one means straight to stdout. A pager that exits non-zero doesn't change the exit code; one that can't be run (the shell's 126 or 127, or cmd's 9009) is exit 2. When stdout isn't a terminal, the page is plain text, with no escapes and no pager. `apropos` and `whatis` never use a pager.

### Offline cache

Pages, the sitemap and the topic index are cached on a host in `$XDG_CACHE_HOME/slicc-man`, by default `~/.cache/slicc-man`, and on Windows in `%LOCALAPPDATA%\slicc-man\cache`; in SLICC in `~/.cache/slicc-man`, which lives in OPFS, so it survives reloads.

Each site has its own directory, named by the base URL's host and port (`www.sliccy.com`, `127.0.0.1-8080`), with one JSON file per page, `sitemap.json`, `index.json` and one `search-<hash>.json` per [site search](#the-site-search) query. A copy is fresh for the response's `Cache-Control` `max-age` (the site sends 4 hours), and 4 hours without one.

- **On a host,** `scman` revalidates a stale copy with `If-Modified-Since` (the response's `Last-Modified`): `304` keeps it and makes it fresh again, `200` replaces it, and `404` drops it, so the topic has no page.
- **In SLICC,** the commands fetch through the kernel's network transport, which can be the page's own `fetch`, bound by CORS. `If-Modified-Since` isn't CORS-safelisted and would need a preflight the site doesn't answer, so no request carries a conditional header, or any header of its own: a stale copy is refreshed with a plain `GET`, where `200` replaces it and `404` drops it.

When the site can't be reached, or answers 5xx, a cached copy is shown however old, after one line on stderr, `<cmd>: <url>: <reason>; showing the copy cached <date>`. With nothing cached, the command prints `<cmd>: <url>: <reason>` and exits 2. The cache is written atomically (a temporary file renamed into place), so two commands at once never see half a page; a cache that can't be written is skipped silently.

`apropos` and `whatis` read the index: every `/man/<topic>` entry of the sitemap, with its description, the first paragraph of its page, as plain text on one line. The index is built from the cached sitemap and pages, fetching what is missing or stale (through the same cache, several pages at a time), and is cached itself under the same rules. A page that fails to load is listed without a description, and an index with a failed page isn't cached, so the next command tries that page again. After an HTTP error (a 404 or a 5xx), the other pages are still fetched; after a network error or a timeout, no more are fetched, and the rest come from the cache.

With `--local`, `apropos` reads the cached index however old, else builds it from the cached sitemap and pages without fetching (and doesn't cache that index), and fetches nothing at all.

`SLICC_MAN_URL` overrides the base URL `https://www.sliccy.com`: pages are `$SLICC_MAN_URL/man/<topic>.md`, the sitemap `$SLICC_MAN_URL/sitemap.xml` (whose entries count by their path, whatever their host), and the site search `$SLICC_MAN_URL/.well-known/search`. The tests point it at a local server.

### Fallback

In SLICC only: when a topic has no page and is a command on `PATH`, `man` prints `No manual entry for <topic>; showing <topic> --help` to stderr, then the output of `<topic> --help` (stdout and stderr together, as plain text with escape sequences and other control characters dropped, through the pager when stdout is a terminal), and that topic counts as found, so `man` can exit 0. The fallback doesn't apply to a section other than 1, `-w`, `-k`, `-f` or `-l`. On a host there is none; the host has its own `man`.

### `--upgrade`

Every command takes `--upgrade`, and nothing else with it: `scman` on a host, and `man`, `apropos`, `whatis` and `scman` in SLICC.

- **Installed by the installer:** it runs the latest release's installer (`install.sh`, or `install.ps1` on Windows) with `--dir` set to the command's directory, so the new version replaces the old one in place, then prints `<cmd>: <old> → <new>` (as `scman: 1.2.0 → 1.3.0`), or `<cmd>: already up to date (<version>)`, to stdout and exits 0. If the installer fails, its stderr is passed through and the command exits 1.
- **Installed with npm:** it prints `npm install -g @ai-ecoverse/slicc-man@latest` to run instead, and exits 0.
- **In SLICC:** it prints `pnpm add -g @ai-ecoverse/slicc-man@latest` to run, and exits 0; it installs nothing itself.

The launcher sets `SCMAN_INSTALL_DIR` to its own directory; that is how `scman` knows the installer put it there, and without it `scman` counts as installed with npm. `scman` removes the variable before it starts a pager or the installer.

The installer is downloaded from `https://github.com/ai-ecoverse/slicc-man/releases/latest/download/` (or `SLICC_INSTALL_BASE_URL`, which also replaces the URL for the installer's own downloads) into a temporary directory, with 60 seconds for the download, and run as `sh install.sh --dir DIR`, or `powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File install.ps1 -Dir DIR` (else `pwsh.exe`) without `PSModulePath` in its environment, since Windows PowerShell started with pwsh 7's `PSModulePath` loses `Get-FileHash`. Its stderr is passed through. `--upgrade` goes on once the installer has exited, waiting at most 500 ms more for its stdout, so a process the installer left running can't hold it. The installer's line `scman <version> installed to <launcher>` names the new version. These are the installer failing, exit 1:

- a failed download, `<cmd>: could not download <url>: <reason>` (for an HTTP error status, `<cmd>: could not download <url>: HTTP <status>`, with its body cancelled, not left open);
- a download over 60 seconds, `<cmd>: download timed out`;
- an installer that doesn't print that line, `<cmd>: install.sh did not say which version it installed`;
- no `sh` or PowerShell, `<cmd>: no shell found to run install.ps1 (tried powershell.exe, pwsh.exe)`.

### Platforms

| platform | commands | cache | pager | network |
| --- | --- | --- | --- | --- |
| SLICC | `man`, `apropos`, `whatis`, `scman` | `~/.cache/slicc-man`, in OPFS | `less -R` (seven's `less`) | the kernel's network transport |
| macOS | `scman` | `$XDG_CACHE_HOME/slicc-man`, else `~/.cache/slicc-man` | `less -R` | direct HTTPS |
| Linux | `scman` | `$XDG_CACHE_HOME/slicc-man`, else `~/.cache/slicc-man` | `less -R` when installed, else stdout | direct HTTPS |
| Windows | `scman` (`scman.ps1`, `scman.cmd`) | `%LOCALAPPDATA%\slicc-man\cache` | `less -R` through `cmd /c` when on `PATH` (Git for Windows has one), else stdout | direct HTTPS |

`scman -k` and `scman -f` are its `apropos` and `whatis`. Other Unix systems are treated as Linux.

## Development

```sh
npm install
npm run lint
npm test
npm run test:unit
```

- `npm run lint`: Biome, the no-comment check and the other [slicc-shared-web](https://github.com/ai-ecoverse/slicc-shared-web#rules-every-repo-follows) checks, then `shellcheck -s sh` and `dash -n` on `install.sh`.
- `npm test`: the integration tests in `test/integration/`. `slicc.test.mjs` installs what `npm pack` ships into a [headless slicc-kernel](https://github.com/ai-ecoverse/slicc-kernel#headless-in-node-for-tests) and runs the commands there; `host.test.mjs` runs `scman`, with `win32` forced for the Windows branches; `install.test.mjs` runs `scripts/assets.mjs`, `install.sh` and `--upgrade`, and `install.ps1` when `pwsh` is on `PATH`; `repo.test.mjs` checks the workflow, the release config, the package's shape, what `npm pack` ships and the repo rules. They use a local HTTP server on an ephemeral port for the site (`SLICC_MAN_URL`), a temporary cache and fake tools on `PATH`; only CI touches the real site.
- `npm run test:windows`: on Windows, the host tests and `windows.test.mjs`, which installs with `install.ps1` under Windows PowerShell and `pwsh` and runs both launchers for real. Elsewhere it is skipped.
- `npm run test:unit`: the unit tests in the gitignored `test/unit/`, with coverage in `coverage/unit/lcov.info`. The pre-commit hook wants 100% coverage of the changed lines.

CI is `.github/workflows/ci.yml`, which runs [slicc-shared-web's pipeline](https://github.com/ai-ecoverse/slicc-shared-web#pipeline) with Node 26, which the headless kernel needs: `npm run lint`, `npm test` on Linux, `npm run test:windows` on `windows-latest` (`windows-test`) in pull requests and the merge queue, and the Claude and Codex reviews on pull requests. The merge queue requires `ci / integration` and `ci / review`. A push to `main` releases with semantic-release, publishing to npm through trusted publishing with provenance, and attaching `slicc-man-<version>.tgz`, `SHA256SUMS`, `install.sh` and `install.ps1` to the GitHub release.

The code is in `lib/` (options, the Markdown renderer, the cache and index, the site search, apropos and whatis, shared with SLICC), `host/` (`scman.mjs`, the cache directory, the pager, `--upgrade`) and `slicc/` (`main.mjs`, the JS ABI entry: the cache through the kernel's file system, `fetch`, the pager, the fallback and `--upgrade`). `scripts/bundle.mjs` bundles `slicc/main.mjs` and `lib/` with esbuild into `dist/slicc.mjs`, the module `slicc.commands` names, with only `package.json`'s version in it. `dist/` isn't in git: `npm pack` and `npm publish` build it (`prepack`), so a release always ships a bundle of its own sources.

## License

Apache-2.0
