# slicc-man

![A gentleman made of printed pages reads a book in an armchair](https://raw.githubusercontent.com/ai-ecoverse/slicc-man/main/docs/hero.webp)

`man`, `apropos` and `whatis` for [SLICC](https://github.com/ai-ecoverse/slicc), and `scman` for SLICC, macOS, Linux and Windows. They show the manual pages that [www.sliccy.com/man](https://www.sliccy.com/man) already publishes, rendered as man pages in your terminal, and keep a copy so they still work offline.

SLICC's shell has no man-db, groff or mandoc, and its pages live on the website as Markdown. slicc-man renders that Markdown itself, so it needs nothing on the host but Node (and inside SLICC, not even that). In SLICC you get the usual `man`, `apropos` and `whatis`; on your own machine you get `scman`, so your host's `man` is never shadowed.

## Install

In SLICC:

```sh
pnpm add -g @ai-ecoverse/slicc-man
```

That puts `man`, `apropos`, `whatis` and `scman` in `/usr/bin`. They are one ES module run by the kernel's JS ABI (see [slicc-kernel's commands](https://github.com/ai-ecoverse/slicc-kernel#commands)), and need slicc-kernel 1.91.0 or later.

On macOS and Linux:

```sh
curl -fsSL https://get.sliccy.ai/man | sh
```

On Windows, in PowerShell:

```powershell
irm https://get.sliccy.ai/man.ps1 | iex
```

### The installer

The installer puts `scman` in `~/.local/bin` (on Windows `%LOCALAPPDATA%\slicc-man\bin`, added to your `PATH`), and downloads Node 24 or later when none is on `PATH`. Each version lives in its own directory under `~/.local/share/slicc-man` (`%LOCALAPPDATA%\slicc-man` on Windows), so a failed install never breaks the one you have. The same `install.sh` and `install.ps1` are attached to every GitHub release, and work like [slicc-open's installer](https://github.com/ai-ecoverse/slicc-open#the-installer), which slicc-capture, slicc-audio and slicc-man share.

| `install.sh` | `install.ps1` | does |
| --- | --- | --- |
| `--version VERSION` | `-Version VERSION` | install that release instead of the latest |
| `--dir DIR` | `-Dir DIR` | put the launcher in `DIR` |
| `--help` | `-Help` | print the usage |

Options reach `install.sh` after `sh -s --`, and `install.ps1` through a script block:

```sh
curl -fsSL https://get.sliccy.ai/man | sh -s -- --version 1.2.0 --dir ~/bin
```

```powershell
& ([scriptblock]::Create((irm https://get.sliccy.ai/man.ps1))) -Version 1.2.0
```

On Windows, PowerShell won't run `scman.ps1` under the `Restricted`, `AllSigned` or `Undefined` execution policy. The installer says so and suggests `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, or using `scman.cmd` instead. Quote any argument with a comma in it (`scman 'https://x/?a=1,2'`), since PowerShell reads an unquoted `a,b` as two arguments.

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

In order: show the `tree` page, search for pages about installing a package, print `tree`'s one-line description, print the page's URL, render a local Markdown file as a page, and update `scman` in place. In SLICC, `man`, `apropos` and `whatis` do the same, and `scman` is `man` under another name; on a host, `scman -k` and `scman -f` are its `apropos` and `whatis`.

A topic's page is `https://www.sliccy.com/man/<topic>.md`, the topics are the `/man/*` entries of the site's [`sitemap.xml`](https://www.sliccy.com/sitemap.xml), and a page's description is its first paragraph. Every page is in section 1, so `man 1 tree` and `man 'tree(1)'` work, and other sections have no pages.

### man

```
man [options] [section] topic...
```

| option | does |
| --- | --- |
| `-k`, `--apropos` | search, like `apropos` |
| `-f`, `--whatis` | one-line descriptions, like `whatis` |
| `-w`, `--where` | print the page's URL instead of showing it |
| `-l`, `--local-file` | render local Markdown files (`-` for stdin) as pages |
| `-P <pager>`, `--pager=<pager>` | the pager to use |
| `-s <list>`, `--sections=<list>` | the sections to look in |
| `-I`, `--match-case` | look the topic up as typed, not in lower case |
| `-h`, `--help`, `-V`, `--version` | the usage, or the version |
| `--upgrade` | update to the latest release (see [`--upgrade`](#--upgrade)) |

Options work the way man-db's do: they can be grouped (`-Iw`), take their value attached (`-Pcat`) or as the next argument, and come after the topics. man-db options that can't work here, such as `-t`, `-H` or `-M`, say `not supported` and exit 2.

In SLICC, when a topic has no page but is a command on `PATH`, `man` shows that command's `--help` instead, since many of seven's commands have no page yet.

### apropos and whatis

```
apropos [options] keyword...
whatis [options] topic...
```

`apropos` searches topics and descriptions; `whatis` matches topics only. Each match is a man-db style line, such as `tree (1)             - List contents of directories in a tree-like format.`

| option | `apropos` | `whatis` |
| --- | --- | --- |
| none | each keyword is a regular expression | each topic must be a page name exactly |
| `-r`, `--regex` | the default | match topics as regular expressions |
| `-w`, `--wildcard` | match shell wildcards (`*`, `?`, `[…]`) against whole words | match wildcards against whole page names |
| `-e`, `--exact` | match whole topics or whole words | the default |
| `-a`, `--and` | a page must match every keyword | |
| `-l`, `--long` | don't cut lines to the terminal width | the same |
| `--site` | also list the site's pages that aren't man pages | |
| `--local` | use no network at all, only the cache | |

### The site search

`apropos` also asks www.sliccy.com's search, so a question in plain words, such as `apropos "install a package"`, finds pages that don't contain those words. It asks for keywords of more than one word, and for a single word that matched nothing locally, but not with `-r`, `-w`, `-e` or `--local`, and never for `whatis`. Its hits are added after the local matches, and the search never makes `apropos` fail: when it is unavailable, you get the local matches and at most one line on stderr.

### Exit codes

| code | means |
| --- | --- |
| 0 | done |
| 1 | `--upgrade` on a host, when the installer fails |
| 2 | a usage error, an option that isn't supported, or an operational error: the site unreachable with nothing cached, a pager that can't be run, a file `-l` can't read |
| 16 | a topic has no page, or a keyword matched nothing |

`man nope` prints `No manual entry for nope` to stderr and exits 16; with several topics, the others are still shown.

### Output

On a terminal, pages are bold and underlined and go through a pager: `-P`, else `MANPAGER`, else `PAGER`, else `less -R` when it is on `PATH`, else straight to the terminal. Through a pipe, a page is plain text with no escapes and no pager. `apropos` and `whatis` never use a pager.

| variable | does |
| --- | --- |
| `MANWIDTH` | the width to wrap at (else the terminal's, else 80) |
| `MANPAGER`, `PAGER` | the pager, a command line run by the shell; empty means none |
| `NO_COLOR` | when set and not empty, no bold or underline escapes |
| `XDG_CACHE_HOME` | where the cache goes on macOS and Linux |
| `SLICC_MAN_URL` | another site instead of `https://www.sliccy.com`, for mirrors and tests |
| `SLICC_INSTALL_BASE_URL` | another place to download releases from, for the installers and `--upgrade`, for mirrors and tests |
| `HTTPS_PROXY`, `HTTP_PROXY`, `NO_PROXY` | honoured, the way curl does, by the launcher the installer writes |

## Offline cache

Pages, the sitemap, the topic index and search answers are cached, one directory per site:

| platform | cache |
| --- | --- |
| SLICC | `~/.cache/slicc-man`, in OPFS, so it survives reloads |
| macOS, Linux | `$XDG_CACHE_HOME/slicc-man`, by default `~/.cache/slicc-man` |
| Windows | `%LOCALAPPDATA%\slicc-man\cache` |

A cached copy is fresh for as long as the site's `Cache-Control` says, 4 hours. After that it is checked again: on a host with `If-Modified-Since`, in SLICC with a plain request, because there the browser's CORS rules allow no extra headers. When the site can't be reached, the cached copy is shown however old, after one line on stderr saying when it was cached. With nothing cached, the command says why and exits 2. `apropos --local` uses only the cache and never touches the network.

## `--upgrade`

Every command takes `--upgrade`:

- **Installed with the installer:** it downloads and runs the latest release's installer for the directory `scman` is in, then prints `scman: 1.2.0 → 1.3.0`, or `scman: already up to date (1.3.0)`.
- **Installed with npm:** it prints `npm install -g @ai-ecoverse/slicc-man@latest` for you to run.
- **In SLICC:** it prints `pnpm add -g @ai-ecoverse/slicc-man@latest` for you to run.

## Platforms

| platform | commands | pager | network |
| --- | --- | --- | --- |
| SLICC | `man`, `apropos`, `whatis`, `scman` | seven's `less -R` | the kernel's network transport |
| macOS | `scman` | `less -R` | direct HTTPS |
| Linux | `scman` | `less -R` when installed, else none | direct HTTPS |
| Windows | `scman` (`scman.ps1`, `scman.cmd`) | `less -R` through `cmd` when on `PATH` (Git for Windows has one), else none | direct HTTPS |

Other Unix systems are treated as Linux.

## What it guarantees

- On a host, only `scman` is installed; the host's `man`, `apropos` and `whatis` are left alone.
- A topic never escapes the page URL or the cache directory: a name that isn't a page name fetches nothing.
- Nothing from a page, a search answer or a `--help` reaches the terminal as a control sequence, and nothing from them is run.
- The only programs slicc-man starts are the pager (through `/bin/sh`, or `cmd.exe` on Windows), `<topic> --help` (in SLICC, for a missing page) and, on `--upgrade`, the release's installer.
- It talks only to www.sliccy.com (or `SLICC_MAN_URL`), and for installs and upgrades to GitHub releases and nodejs.org.
- The installer checks every download against its checksum before unpacking it, never leaves a half-installed version, never changes PowerShell's execution policy, and on Windows prints the command that undoes its `PATH` change.

## Related

- [slicc-kernel](https://github.com/ai-ecoverse/slicc-kernel#commands): runs the SLICC commands.
- [slicc-open](https://github.com/ai-ecoverse/slicc-open#the-installer): the installer that slicc-open, [slicc-capture](https://github.com/ai-ecoverse/slicc-capture#install), [slicc-audio](https://github.com/ai-ecoverse/slicc-audio#install) and slicc-man share.
- [sliccy-ai](https://github.com/ai-ecoverse/sliccy-ai#how-it-works): serves the `get.sliccy.ai` installer URLs.
- [slicc-website](https://github.com/ai-ecoverse/slicc-website#content-authoring): the site whose pages slicc-man shows.
- [slicc-shared-web](https://github.com/ai-ecoverse/slicc-shared-web#pipeline): the lint, test, review and release pipeline.

## Development

```sh
npm install
npm run lint
npm test
npm run test:unit
```

- `npm run lint`: Biome and the [slicc-shared-web](https://github.com/ai-ecoverse/slicc-shared-web#rules-every-repo-follows) checks, then `shellcheck` and `dash -n` on `install.sh`.
- `npm test`: the integration tests in [`test/integration/`](test/integration), which specify the behaviour. They run the SLICC commands in a headless slicc-kernel, `scman` on the host, the installers and `--upgrade`, against a local HTTP server on an ephemeral port (`SLICC_MAN_URL`), a temporary cache and fake tools on `PATH`. Only CI touches the real site.
- `npm run test:windows`: on Windows, the host tests and the real installs and launchers.
- `npm run test:unit`: the gitignored unit tests in `test/unit/`, with coverage in `coverage/unit/lcov.info`; the pre-commit hook wants 100% of the changed lines.

CI is [`ci.yml`](.github/workflows/ci.yml), on [slicc-shared-web's pipeline](https://github.com/ai-ecoverse/slicc-shared-web#pipeline): lint, the integration tests on Linux and Windows, and Claude and Codex reviews on pull requests. A push to `main` releases with semantic-release to npm and to a GitHub release with `slicc-man-<version>.tgz`, `SHA256SUMS`, `install.sh` and `install.ps1`.

The code is in `lib/` (options, the Markdown renderer, the cache, the site search, apropos and whatis), `host/` (`scman` on a host) and `slicc/` (the JS ABI entry). `scripts/bundle.mjs` bundles `slicc/` and `lib/` into `dist/slicc.mjs` when the package is packed.

## License

Apache-2.0
