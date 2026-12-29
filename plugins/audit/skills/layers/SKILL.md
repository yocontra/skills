---
name: layers
description: "Untangle spaghetti dependencies by generating a package graph from the code, placing packages into layers, and cutting import cycles and upward imports until the graph is clean. Use for circular imports, layering violations, or tangled packages."
effort: high
---

$ARGUMENTS

# Layers audit

This skill untangles dependencies. It generates the package graph from the code, puts every package in a layer, and removes cycles and upward imports until the script finds none. Fewer paths through the code mean fewer places where a change can surprise you, so every edit here must remove a dependency, not hide it.

The work is split so that the graph cannot be invented or go stale:

| Part | Owner |
|---|---|
| Packages, edges, cycles, inversions, exit status | The script. Every edge has a `file:line` witness. |
| The intended order of the layers, and which edge to cut | You, after you read the code behind the edge |
| The graph itself | Nobody edits it. To change the graph, change the code and run the script again. |

Never add, drop, or correct an edge by hand, in the report or in a diagram. If the script misses something, extend it with an [extractor](#add-a-language).

## Generate the graph

```bash
python3 "${CLAUDE_PLUGIN_ROOT}/scripts/layer_graph.py" <repo> --limit 40
```

If `${CLAUDE_PLUGIN_ROOT}` does not expand, use the path relative to this file: `../../scripts/layer_graph.py`.

It needs Python 3.11 or later and nothing else. If `python3` is older, run it with `uv run --python 3.12` or install one (`brew install python`). It reads C/C++/Objective-C, C#, Dart, Go, Java/Kotlin, JavaScript/TypeScript (also in `.vue`, `.svelte`, and `.astro` files), PHP, Python, Rust, and Swift. It leaves out tests, vendored code, and hidden directories. Exit status: 0 clean, 1 violations, 2 nothing to analyze or bad input.

| Option | Use |
|---|---|
| `--unit manifest` | One node per workspace package. In a repo with two or more package manifests, run this first, then the default (one node per directory). |
| `--only <path>`, `--depth N` | Limit the graph to one area, or merge deep directories when there are too many nodes to judge |
| `--rules <file>` | Check a declared layer order. Without it, only cycles are violations. |
| `--edge FROM TO` | List every import behind one edge |
| `--extractor .EXT=PROGRAM` | Read a language that the script does not know |
| `--format mermaid` or `json` | A diagram for the report, or the full data. Send JSON to a file or a filter, not to the conversation. |

Read the GAP sections before you trust a clean result. Unknown languages, computed imports, and unresolved imports are edges that the graph does not have. Dependency injection, reflection, and calls over the network never show as imports.

Swift and C# files see each other's types with no import that names the file, so there an edge means "uses a type that the other directory declares". Free functions and extension members do not count. "Declared in N packages" means the name alone cannot tell which one is used, which is common for per-platform variants. `--unit manifest` often settles it.

### Add a language

An unknown language is not a reason to stop, and it is not a reason to draw the graph from memory. When the GAP section lists a language that holds real parts of the project, write a small extractor in `$RUN_DIR` and pass it with `--extractor`. Do the same with a built-in extension when the project resolves imports in a way that the script does not follow, because an extractor replaces the built-in reader.

The script runs the program in the repo root, twice, on every call. It sends file paths on stdin, one per line, and expects one JSON object per internal import on stdout:

```json
{"from": "lib/a.rb", "line": 3, "spec": "../db/user", "to": "db/user.rb"}
```

- `spec` is text that is on that line. `to` is a file or directory in the repo, or `null` when an internal import does not resolve. Leave out external imports.
- Compute every record from the files. Prefer the language's own parser or build tool when it is installed (`ruby -rripper`, `mix xref`, `cargo metadata`), and use patterns if it is not. Never write edges into the program.
- Where files refer to each other by name with no import (Elixir, or Ruby with autoload), index the declarations first, then match the uses.
- The script rejects a record whose text is not on that line, a path that does not exist, and output that changes between two runs. It cannot detect a wrong `to` or a missed import, so compare about 10 edges and 2 or 3 whole files with the code before you rely on the graph.

Name the extractor in the report and include its source, because the graph cannot be made again without it. If the user wants a permanent check, commit it next to the rules file.

## Declare the layers

Depth in the graph is derived from the edges, so depth alone can never show an inversion. An inversion needs an intended order to compare with. Write that order as a rules file, highest layer first:

```json
{"layers": [
  {"name": "entry",  "packages": ["cmd/*", "src/routes*"]},
  {"name": "domain", "packages": ["src/billing*", "src/orders*"]},
  {"name": "base",   "packages": ["src/lib*"]}
]}
```

A package may import its own layer or a lower one. Patterns are globs, `*` also matches `/`, and the first match wins. A package that matches no layer is a violation. Files at the repo root are the package `.`.

- If the repo already declares an order (a rules file, an architecture doc, lint boundaries), use it.
- If not, derive 3 to 6 layers from what each package is for: entry points, features, domain, infrastructure, base. Decide from its role, not from its present imports. An order copied from the present depths passes by construction and proves nothing.
- Keep the file in the run's temp dir (`RUN_DIR=$(mktemp -d "${TMPDIR:-/tmp}/audit-layers.XXXXXX")`) and print it in the report. Commit it only if the user asks for a permanent check. In that case, also add the script run to their CI.

## Iterate

The default is to fix. When the user asks only for a report, a graph, or a plan, stop after the first graph and list the violations with the cut you recommend for each.

Before the first edit, do the [fix-mode safeguards](../../shared/agent-protocol.md#fix-mode-safeguards): find and run the project's checks, and record the git baseline (or, outside git, make a backup outside the folder). Then repeat:

1. Take one violation. Do cycles first, because layers mean nothing inside a cycle, and start with the lightest edge.
2. Run `--edge` and read the code at those lines. Find out why the lower package needs the higher one.
3. Make the smallest cut that keeps behavior the same:

   | Cause | Cut |
   |---|---|
   | A type, constant, or helper lives too high | Move it down to the package that owns the concept |
   | Two packages need the same piece | Move that piece to a lower package named for what it is |
   | Low code calls up to notify or to fetch | Pass the value or a callback in from above |
   | One directory holds an entry or index file and shared files, so its children import their parent | Move the shared files to their own directory |
   | Two packages change together and mean one thing | Merge them |
   | The import goes through a barrel or index file | Import the real module |
   | Nothing uses the code | Delete it |

4. Update the callers directly. Do not leave a re-export at the old path, because it keeps the old edge.
5. Run the script again, then the project's checks. Keep the edit only if the violation is gone, no new one came, and the checks give the baseline result. If not, undo that edit only.

These changes satisfy the script but leave the tangle, so do not use them: a lazy or computed import, a string lookup in place of an import, a catch-all `common` or `utils` package, a wider pattern or a reordered rules file, or a package hidden with `--only`. If the declared order is wrong, correct it once, and state the change and the reason in the report.

Stop when the script exits 0 for the rules file. Also stop after 10 rounds that each clear at least one violation, or after 2 rounds in a row that clear none. List what remains and the reason. A clean exit is necessary but not sufficient: read the final layer list once, and check that each package's layer agrees with what the package does.

Do the work inline. The script finds the violations, so hunters and skeptics have nothing to add. Cuts change shared files, so do them one at a time.

## Report

```
VERDICT: CLEAN | ISSUES_FOUND
GRAPH: packages N, edges before → after, paths before → after, cycles before → after, inversions before → after

ISSUES:
- [LAYER-001] SEVERITY: High|Medium|Low | FILE: path:line | CLASS: cycle|inversion|misplaced | TITLE: <from> → <to> | FIX: <the cut>
```

`paths` counts the routes from top packages to bottom ones, with each cycle counted as one node. It can go up when a cycle opens, so compare it only between graphs without cycles.

After the block, print the rules file, the extractor if you wrote one, the cuts made and the check results, the gaps, and the exact command that makes the graph again. For a graph of about 30 nodes or fewer, include the `--format mermaid` output verbatim. Leave the edits uncommitted unless the user asked for a commit.

## Exit checklist

- [ ] The last script run came after the last edit, and the verdict agrees with its exit status.
- [ ] The project's checks ran again, and every new failure is reported or undone.
- [ ] The diff holds only intended edits, with no re-export left at an old path.
- [ ] The temp dir is removed by its literal path (`rm -rf /tmp/audit-layers.a1b2c3`), after the rules file and any extractor are in the report. Shell variables do not survive between calls.
- [ ] The report is printed, with its gaps.
