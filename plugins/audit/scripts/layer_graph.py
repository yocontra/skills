#!/usr/bin/env python3
"""Generate a layered package graph from source imports and check it.

Every edge comes from an import statement and carries a file:line witness.
Output is sorted and has no timestamps, so the same tree gives the same bytes.

  layer_graph.py [ROOT]                       summary, layers, violations, gaps
  layer_graph.py ROOT --rules layers.json     also check a declared layer order
  layer_graph.py ROOT --unit manifest         one node per workspace package
  layer_graph.py ROOT --edge FROM TO          every import behind one edge
  layer_graph.py ROOT --format json|mermaid   full graph, or a diagram

Rules file, highest layer first. A package may import its own layer or a lower one:

  {"layers": [{"name": "app",  "packages": ["src/app", "src/app/*"]},
              {"name": "core", "packages": ["src/core*"]}]}

Languages: C/C++/Objective-C, C#, Dart, Go, Java/Kotlin, JavaScript/TypeScript
(with Vue, Svelte, Astro), PHP, Python, Rust, Swift. For any other language, pass
an extractor, a program that this script runs on each call:

  layer_graph.py ROOT --extractor .rb=/path/to/ruby_imports.py

It runs in ROOT, reads file paths on stdin (one per line), and prints one JSON
object per internal import: {"from": file, "line": n, "spec": text, "to": path}.
"to" is a file or directory in the repo, or null when it does not resolve. The
run fails if "spec" is not on that line, a path does not exist, or two runs differ.

Exit status: 0 clean, 1 violations, 2 nothing to analyze or bad input.
"""

import argparse
import ast
import json
import os
import posixpath
import re
import subprocess
import sys
import warnings
from bisect import bisect_right
from collections import Counter, defaultdict
from fnmatch import fnmatchcase

import layer_languages

try:
    import tomllib
except ImportError:
    print(
        f"layer_graph: needs Python 3.11 or later, this is {sys.version.split()[0]}."
        " Run it with `uv run --python 3.12`, or install one: brew install python",
        file=sys.stderr,
    )
    sys.exit(2)

JS_EXTS = (".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs")
PAGE_EXTS = (".vue", ".svelte", ".astro")
LANGS = {
    ".go": "go",
    ".py": "python",
    ".rs": "rust",
    **dict.fromkeys(JS_EXTS + PAGE_EXTS, "js"),
    **layer_languages.LANGS,
}
UNSUPPORTED = set(
    ".clj .cljs .cr .elm .erl .ex .exs .f90 .fs .groovy .hs .jl .lua .ml .nim .pas .pl"
    " .pm .r .rb .scala .sol .zig".split()
)
MANIFESTS = ("package.json", "go.mod", "pyproject.toml", "Cargo.toml", "pubspec.yaml")
BUILD_FILES = re.compile(r"^(build\.gradle(\.kts)?|pom\.xml|.*\.csproj)$")
NOT_SOURCE = re.compile(r"^(Package(@.*)?\.swift|.*\.gradle\.kts)$")
# Every hidden directory is skipped too.
SKIP_ALWAYS = {"node_modules", "vendor", "Pods", "Carthage"}
SKIP_UNTRACKED = {"dist", "build", "target", "venv", "__pycache__", "site-packages"}
TEST_DIR = re.compile(
    r"(^|/)(tests?|__tests__|__mocks__|testdata|e2e|benches|examples|androidtest"
    r"|(?-i:[\w.-]*[a-z0-9.](UI)?Tests))(/|$)",
    re.I,
)
TEST_FILE = re.compile(
    r"(_test\.\w+|^test_.*\.py|^conftest\.py|^tests?\.rs|\.(test|spec|stories)\.\w+"
    r"|[a-z0-9]Tests?\.(swift|java|kt|cs|php|mm?))$"
)

COMMENT = r"(?P<comment>//[^\n]*|/\*.*?\*/)"
QUOTED = r'"(?:\\.|[^"\\\n])*"'
TOKENS = {
    "js": re.compile(
        COMMENT
        + r"|(?P<regex>(?<=[=(,:;!&|?{}\[\n])[ \t]*/(?![/*])"
        + r"(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n\[])+/)"
        + rf"|(?P<str>{QUOTED}|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)",
        re.S,
    ),
    "go": re.compile(
        COMMENT + rf"|(?P<regex>'(?:\\.[^'\n]*|[^'\\\n])')|(?P<str>{QUOTED}|`[^`]*`)",
        re.S,
    ),
    "rust": re.compile(
        COMMENT
        + r"|(?P<regex>'(?:\\.[^'\n]*|[^'\\\n])')"
        + r'|(?P<str>\bb?r(?P<h>#*)".*?"(?P=h)|"(?:\\.|[^"\\])*")',
        re.S,
    ),
    **layer_languages.TOKENS,
}


class ExtractorError(Exception):
    """An extractor failed, or it reported an import that the code does not have."""


def mask(source, lang):
    """Drop comments and replace each string with "N", keeping line numbers."""
    strings = []

    def replace(match):
        text = match.group(0)
        newlines = "\n" * text.count("\n")
        if match.lastgroup == "comment" or match.group("comment"):
            return " " + newlines
        if match.group("regex"):
            return " 0 " + newlines
        if lang == "js" and text[0] == "`" and ("${" in text or newlines):
            return "`" + newlines + "`"
        strings.append(text[1:-1])
        return f'"{len(strings) - 1}"{newlines}'

    return TOKENS[lang].sub(replace, source), strings


def load_jsonc(path):
    """Parse JSON that may have comments and trailing commas (tsconfig)."""
    with open(path, encoding="utf-8-sig") as handle:
        text = handle.read()
    keep_strings = re.compile(rf"({QUOTED})|//[^\n]*|/\*.*?\*/", re.S)
    text = keep_strings.sub(lambda m: m.group(1) or "", text)
    text = re.sub(rf"({QUOTED})|,(?=\s*[}}\]])", lambda m: m.group(1) or "", text)
    return json.loads(text)


def join(*parts):
    path = posixpath.normpath(posixpath.join(*parts))
    return "" if path == "." else path


def parents(path):
    """The directories that contain path, nearest first, ending with the root."""
    while path:
        path = posixpath.dirname(path)
        yield path


class Tree(layer_languages.MoreLanguages):
    """The source files of one repo, and how imports resolve inside it."""

    def __init__(self, root, include_tests=False, extractors=None):
        self.root = os.path.realpath(root)
        self.files, self.aliases, self.sources = set(), {}, []
        self.unsupported, self.gaps, self.tests_skipped = Counter(), [], 0
        self.manifests, self.swift_packages = {}, []
        self.extractors = extractors or {}
        for path in self._list():
            full = self.abs(path)
            if os.path.islink(full):
                target = os.path.relpath(os.path.realpath(full), self.root)
                self.aliases[path] = target.replace(os.sep, "/")
                continue
            if not os.path.isfile(full):
                continue
            self.files.add(path)
            directory, name = posixpath.split(path)
            ext = posixpath.splitext(name)[1]
            if name in MANIFESTS:
                self._manifest(path, directory, name)
            elif BUILD_FILES.match(name):
                self.manifests.setdefault(directory, {})["build"] = directory or "."
            elif name == "Package.swift":
                self.swift_packages.append(directory)
            readable = ext in LANGS or ext in self.extractors
            if NOT_SOURCE.match(name) or not (readable or ext in UNSUPPORTED):
                continue
            if not include_tests and (
                TEST_DIR.search(directory) or TEST_FILE.search(name)
            ):
                self.tests_skipped += 1
            elif readable:
                self.sources.append(path)
            else:
                self.unsupported[ext] += 1
        self.dirs = {d for f in self.files for d in parents(f)}
        self.source_dirs = {posixpath.dirname(f) for f in self.sources}
        self.go_modules = self._names("go.mod")
        self.js_packages = self._names("package.json")
        self.crates = self._names("Cargo.toml")
        self.py_roots = self._python_roots()
        self.dart_packages = self._names("pubspec.yaml")
        self._tsconfigs = {}
        self._load_languages(mask)
        self._extracted = {
            ext: self._extract(ext, program)
            for ext, program in sorted(self.extractors.items())
        }

    def abs(self, path):
        return os.path.join(self.root, *path.split("/")) if path else self.root

    def read(self, path):
        with open(self.abs(path), encoding="utf-8-sig") as handle:
            return handle.read()

    def _list(self):
        git = subprocess.run(
            ["git", "-C", self.root, "ls-files", "-coz", "--exclude-standard"],
            capture_output=True,
        )
        if git.returncode == 0:
            found = os.fsdecode(git.stdout).split("\0")
            return sorted({p for p in found if p and not self._skipped(p)})
        paths = []
        for base, dirs, names in os.walk(self.root):
            skip = SKIP_ALWAYS | SKIP_UNTRACKED
            dirs[:] = [d for d in dirs if d not in skip and d[0] != "."]
            rel = os.path.relpath(base, self.root).replace(os.sep, "/")
            paths += [join(rel, name) for name in names]
        return sorted(paths)

    @staticmethod
    def _skipped(path):
        folders = path.split("/")[:-1]
        return any(f in SKIP_ALWAYS or f.startswith(".") for f in folders)

    def _manifest(self, path, directory, kind):
        """Record a manifest that names a package. Others are only config files."""
        try:
            text = self.read(path)
            if kind == "go.mod":
                found = re.search(r'^module\s+"?([^\s"]+)', text, re.M)
                name = found and found.group(1)
            elif kind == "pubspec.yaml":
                found = re.search(r"^name:\s*[\"']?(\w+)", text, re.M)
                name = found and found.group(1)
            elif kind == "package.json":
                name = json.loads(text).get("name")
            else:
                data = tomllib.loads(text)
                poetry = data.get("tool", {}).get("poetry", {})
                table = data.get("package") or data.get("project") or poetry
                name = table.get("name")
                if kind == "Cargo.toml" and name:
                    name = data.get("lib", {}).get("name", name).replace("-", "_")
        except (ValueError, AttributeError) as error:
            self.gaps.append(f"unparsed manifest {path}: {error}")
            return
        if name:
            self.manifests.setdefault(directory, {})[kind] = name

    def _names(self, kind):
        found = sorted((m[kind], d) for d, m in self.manifests.items() if kind in m)
        return dict(found)

    def _python_roots(self):
        roots = {"", "src"}
        for directory, kinds in self.manifests.items():
            if "pyproject.toml" in kinds:
                roots |= {directory, join(directory, "src")}
        for path in self.sources:
            if path.endswith(".py") and self._in_package(path):
                roots.add(self._python_root(path))
        return sorted(roots & self.dirs)

    def _in_package(self, path):
        return join(posixpath.dirname(path), "__init__.py") in self.files

    def _python_root(self, path):
        for directory in parents(path):
            if join(directory, "__init__.py") not in self.files:
                return directory
        return ""

    def first_file(self, candidates):
        for path in candidates:
            path = self.aliases.get(path, path)
            if path in self.files:
                return path
        return None

    # Each scanner yields (line, specifier, target). A target is a file or a
    # directory in the repo, a tuple of files that declare the same name, None for
    # an external import, or "?" when an internal import does not resolve.

    def imports(self, path):
        ext = posixpath.splitext(path)[1]
        if ext in self.extractors:
            yield from self._extracted[ext][path]
            return
        lang = LANGS[ext]
        if lang == "python":
            yield from self._python(path, self.read(path))
            return
        if ext in layer_languages.LANGS:
            text, strings = self.masked(path)
        else:
            source = self.read(path)
            text, strings = mask(
                scripts_of(source) if ext in PAGE_EXTS else source, lang
            )
        breaks = [m.start() for m in re.finditer("\n", text)]
        scan = getattr(self, "_" + lang)
        for offset, spec, target in scan(path, text, strings):
            yield bisect_right(breaks, offset - 1) + 1, spec, target

    def _extract(self, ext, program):
        """Run an extractor twice and check each import it reports."""
        paths = [p for p in self.sources if p.endswith(ext)]
        command = [sys.executable, program] if program.endswith(".py") else [program]
        outputs = []
        for _ in range(2):
            try:
                done = subprocess.run(
                    command,
                    input="".join(p + "\n" for p in paths),
                    capture_output=True,
                    cwd=self.root,
                    text=True,
                )
            except OSError as error:
                raise ExtractorError(f"{program}: {error}") from error
            if done.returncode:
                # The tail holds the exception; a full traceback would flood the caller.
                detail = done.stderr.strip()[-500:]
                raise ExtractorError(f"{program}: exit {done.returncode}: {detail}")
            outputs.append(done.stdout)
        if outputs[0] != outputs[1]:
            raise ExtractorError(f"{program}: two runs gave different output")
        found, lines = {path: [] for path in paths}, {}
        for number, row in enumerate(filter(str.strip, outputs[0].splitlines()), 1):
            where = f"{program}: output line {number}"
            try:
                item = json.loads(row)
                source, line, spec = item["from"], item["line"], item["spec"]
                target = item["to"]
            except (ValueError, KeyError, TypeError) as error:
                raise ExtractorError(f"{where}: bad record: {error!r}") from error
            if source not in found:
                raise ExtractorError(f"{where}: {source!r} was not in the input")
            if source not in lines:
                lines[source] = self.read(source).split("\n")
            valid = isinstance(line, int) and 0 < line <= len(lines[source])
            if not (valid and spec and spec in lines[source][line - 1]):
                raise ExtractorError(f"{where}: {spec!r} is not at {source}:{line}")
            if target is not None:
                target = join(target)
                if target not in self.files and target not in self.dirs:
                    raise ExtractorError(f"{where}: no such path {target!r}")
            found[source].append((line, spec, "?" if target is None else target))
        if paths and not any(found.values()):
            self.gaps.append(f"extractor for {ext} found no imports: {program}")
        return found

    def _go(self, path, text, strings):
        for block in re.finditer(r"^import\s*(\([^)]*\)|[^\n]*)", text, re.M):
            for item in re.finditer(r'"(\d+)"', block.group(1)):
                spec = strings[int(item.group(1))]
                yield block.start(1) + item.start(), spec, self._go_target(spec)

    def _go_target(self, spec):
        for module in sorted(self.go_modules, key=len, reverse=True):
            if spec == module or spec.startswith(module + "/"):
                target = join(self.go_modules[module], spec[len(module) + 1 :])
                return target if target in self.source_dirs else "?"
        return None

    def _js(self, path, text, strings):
        patterns = (
            r'(?<![\w.$])(?:import|export)\b[^;"()=]*?\bfrom\s*"(\d+)"',
            r'(?<![\w.$])import\s*"(\d+)"',
            r'(?<![\w.$])(?:import|require)\s*\(\s*"(\d+)"\s*[,)]',
        )
        for pattern in patterns:
            for match in re.finditer(pattern, text):
                spec = strings[int(match.group(1))]
                yield match.start(1), spec, self._js_target(path, spec)
        for match in re.finditer(r'(?<![\w.$])import\s*\(\s*(?!["\s])', text):
            yield match.start(), "import(<computed>)", "?"

    def _js_file(self, base):
        stem, ext = posixpath.splitext(base)
        candidates = [base] + [base + e for e in JS_EXTS + PAGE_EXTS]
        if ext in (".js", ".jsx", ".mjs", ".cjs"):
            candidates += [stem + e for e in JS_EXTS]
        return self.first_file(candidates + [join(base, "index" + e) for e in JS_EXTS])

    def _js_target(self, path, spec):
        spec = spec.split("?")[0]
        if spec.startswith("."):
            return self._js_file(join(posixpath.dirname(path), spec)) or "?"
        for pattern, bases in self._ts_paths(path):
            head, star, tail = pattern.partition("*")
            if star:
                fits = spec.startswith(head) and spec.endswith(tail)
                rest = spec[len(head) : len(spec) - len(tail)]
            else:
                fits, rest = spec == pattern, ""
            if fits:
                for base in bases:
                    found = self._js_file(join(base.replace("*", rest, 1)))
                    if found:
                        return found
        parts = spec.split("/")
        name = "/".join(parts[: 2 if spec[0:1] == "@" else 1])
        if name in self.js_packages:
            home, rest = self.js_packages[name], spec[len(name) + 1 :]
            tries = [rest, join("src", rest)] if rest else ["src", "", "lib"]
            for attempt in tries:
                found = self._js_file(join(home, attempt))
                if found:
                    return found
            return home
        return "?" if spec.startswith(("#", "@/", "~", "/")) else None

    def _ts_paths(self, path):
        for directory in parents(path):
            for name in ("tsconfig.json", "jsconfig.json"):
                config = join(directory, name)
                if config in self.files:
                    if config not in self._tsconfigs:
                        self._tsconfigs[config] = self._load_ts(config, set())
                    return self._tsconfigs[config]
        return []

    def _load_ts(self, config, seen):
        if config in seen or config not in self.files:
            return []
        seen.add(config)
        try:
            data = load_jsonc(self.abs(config))
        except ValueError as error:
            self.gaps.append(f"unparsed config {config}: {error}")
            return []
        home = posixpath.dirname(config)
        options = data.get("compilerOptions") or {}
        base = join(home, options.get("baseUrl", "."))
        found = [
            (pattern, [join(base, target) for target in targets])
            for pattern, targets in sorted((options.get("paths") or {}).items())
        ]
        if "baseUrl" in options:
            found.append(("*", [join(base, "*")]))
        extends = data.get("extends") or []
        linked = [extends] if isinstance(extends, str) else list(extends)
        linked = [e for e in linked if e.startswith(".")]
        linked += [r.get("path", "") for r in data.get("references") or []]
        for link in linked:
            other = join(home, link)
            if not other.endswith(".json"):
                file = other + ".json"
                other = file if file in self.files else join(other, "tsconfig.json")
            found += self._load_ts(other, seen)
        return found

    def _python(self, path, source):
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            module = ast.parse(source)
        for node in ast.walk(module):
            if isinstance(node, ast.Import):
                for name in node.names:
                    target = self._py_target(path, name.name, None)
                    yield node.lineno, name.name, target
            elif isinstance(node, ast.ImportFrom):
                dots = "." * node.level + (node.module or "")
                for name in node.names:
                    if node.level:
                        target = self._py_relative(path, node, name.name)
                    else:
                        target = self._py_target(path, node.module, name.name)
                    yield node.lineno, f"{dots}:{name.name}", target

    def _py_module(self, root, dotted, member):
        """Resolve a dotted module below root. A member may be a submodule."""
        base = join(root, *dotted.split(".")) if dotted else root
        names = [join(base, member)] if member and member != "*" else []
        for name in names + [base]:
            found = self.first_file([name + ".py", join(name, "__init__.py")])
            if found:
                return found
            if name in self.source_dirs and name != root:
                return name
        return None

    def _py_relative(self, path, node, member):
        home = path
        for _ in range(node.level):
            home = posixpath.dirname(home)
        found = self._py_module(home, node.module or "", member)
        if not found and not node.module and home in self.source_dirs:
            return home
        return found or "?"

    def _py_target(self, path, dotted, member):
        head = dotted.split(".")[0]
        own = self._python_root(path)
        roots = [own]
        if head not in sys.stdlib_module_names:
            roots += [r for r in self.py_roots if r != own]
        for root in roots:
            found = self._py_module(root, dotted, member)
            if found:
                return found
        packages = [join(root, head, "__init__.py") for root in roots]
        return "?" if self.first_file(packages) else None

    def _rust(self, path, text, strings):
        crate = next((d for d in parents(path) if d in self.crates.values()), None)
        if crate is None:
            return
        spans, braces = [], re.compile(r"[{}]")
        for match in re.finditer(r"(#\[cfg\(test\)\]\s*)?\bmod\s+\w+\s*\{", text):
            depth, end = 1, len(text)
            for brace in braces.finditer(text, match.end()):
                depth += 1 if brace.group() == "{" else -1
                if not depth:
                    end = brace.end()
                    break
            spans.append((match.start(), end, bool(match.group(1))))
        found = []
        for use in re.finditer(r"\buse\s+([^;]+);", text):
            found += [(use.start(), tree) for tree in expand_use(use.group(1))]
        heads = "|".join(["crate", "self", "super", *map(re.escape, self.crates)])
        inline = re.compile(rf"(?<![\w:])(?:{heads})(?:\s*::\s*\w+)+")
        body = re.sub(r"\buse\s+[^;]+;", lambda m: re.sub(r"\S", " ", m.group(0)), text)
        for match in inline.finditer(body):
            found.append((match.start(), re.sub(r"\s", "", match.group(0))))
        for offset, spec in found:
            around = [test for start, end, test in spans if start <= offset < end]
            if not any(around):
                target = self._rust_target(path, crate, spec, len(around))
                yield offset, spec, target

    def _rust_target(self, path, crate, spec, nesting):
        parts = [p for p in spec.split("::") if p]
        source = join(crate, "src")
        own = path[len(source) + 1 :] if path.startswith(source + "/") else ""
        module = posixpath.splitext(own)[0].split("/") if own else []
        if module and (module[-1] == "mod" or own in ("lib.rs", "main.rs")):
            module.pop()
        if own.startswith("bin/") and parts[:1] == ["crate"]:
            return None
        if not parts:
            return None
        if parts[0] in ("self", "super"):
            while parts and parts[0] in ("self", "super"):
                if parts.pop(0) == "super":
                    if nesting:
                        nesting -= 1
                    elif module:
                        module.pop()
            if nesting:
                return None
            parts = module + parts
        elif parts[0] == "crate":
            parts = parts[1:]
        elif self._rust_file(source, module + parts[:1]):
            parts = module + parts
        elif parts[0] in self.crates:
            source = join(self.crates[parts[0]], "src")
            parts = parts[1:]
        else:
            return None
        for length in range(len(parts), -1, -1):
            target = self._rust_file(source, parts[:length])
            if target:
                return target
        return "?"

    def _rust_file(self, source, module):
        base = join(source, *module)
        if not module:
            return self.first_file([join(base, "lib.rs"), join(base, "main.rs")])
        return self.first_file([base + ".rs", join(base, "mod.rs")])


def scripts_of(page):
    """Keep only the script blocks and frontmatter of a page, on their own lines."""
    blocks = r"\A---\n(.*?)\n---|<script\b[^>]*>(.*?)</script>"
    out, start = [], 0
    for match in re.finditer(blocks, page, re.S | re.I):
        group = match.lastindex
        out.append(re.sub(r"[^\n]", "", page[start : match.start(group)]) + ";")
        out.append(match.group(group))
        start = match.end(group)
    return "".join(out)


def expand_use(tree):
    """Flatten `a::{b, c::{d, e}}` into a::b, a::c::d, a::c::e."""
    opened = tree.find("{")
    if opened < 0:
        return [re.sub(r"\s", "", re.sub(r"\s+as\s+\w+", "", tree))]
    prefix, inner = tree[:opened], tree[opened + 1 : tree.rfind("}")]
    items, depth, start = [], 0, 0
    for index, char in enumerate(inner + ","):
        depth += {"{": 1, "}": -1}.get(char, 0)
        if char == "," and not depth:
            items.append(inner[start:index])
            start = index + 1
    return [p for item in items if item.strip() for p in expand_use(prefix + item)]


def components(nodes, edges):
    """Strongly connected components, dependencies first (iterative Tarjan)."""
    index, low, stack, on_stack, result = {}, {}, [], set(), []
    for start in nodes:
        if start in index:
            continue
        work = [(start, iter(edges[start]))]
        index[start] = low[start] = len(index)
        stack.append(start)
        on_stack.add(start)
        while work:
            node, targets = work[-1]
            for target in targets:
                if target not in index:
                    index[target] = low[target] = len(index)
                    stack.append(target)
                    on_stack.add(target)
                    work.append((target, iter(edges[target])))
                    break
                if target in on_stack:
                    low[node] = min(low[node], index[target])
            else:
                work.pop()
                if work:
                    parent = work[-1][0]
                    low[parent] = min(low[parent], low[node])
                if low[node] == index[node]:
                    group = []
                    while not group or group[-1] != node:
                        group.append(stack.pop())
                        on_stack.discard(group[-1])
                    result.append(sorted(group))
    return result


def build(tree, unit, depth, only):
    """Collect imports into package nodes and edges with witnesses."""

    def package(path):
        is_dir = path in tree.dirs
        directory = path if is_dir else posixpath.dirname(path)
        if unit == "manifest":
            chain = [directory, *parents(directory)]
            directory = next((d for d in chain if d in tree.manifests), "")
        else:
            stem = posixpath.splitext(path)[0]
            if path.endswith(".rs") and stem in tree.source_dirs:
                directory = stem
            if depth:
                directory = "/".join(directory.split("/")[:depth])
        return directory or "."

    prefix = only.strip("/") if only else ""

    def inside(path):
        return not prefix or path == prefix or path.startswith(prefix + "/")

    nodes, witnesses, unresolved = Counter(), defaultdict(set), []
    for path in filter(inside, tree.sources):
        nodes[package(path)] += 1
    for path in filter(inside, tree.sources):
        try:
            found = list(tree.imports(path))
        except (SyntaxError, ValueError, RecursionError) as error:
            tree.gaps.append(f"unparsed file {path}: {error}")
            continue
        for line, spec, target in found:
            if isinstance(target, tuple):
                places = {package(t) for t in target}
                if len(places) == 1:
                    target = target[0]
                elif package(path) in places:
                    continue
                else:
                    spec += f" (declared in {len(places)} packages)"
                    target = "?"
            if target == "?":
                unresolved.append((path, line, spec))
            elif target is not None and inside(target):
                source, dest = package(path), package(target)
                if source != dest and dest in nodes:
                    witnesses[source, dest].add((path, line, spec))
    return nodes, witnesses, sorted(set(unresolved))


def load_rules(path):
    with open(path, encoding="utf-8") as handle:
        layers = json.load(handle)["layers"]
    for layer in layers:
        if not isinstance(layer["name"], str) or not isinstance(
            layer["packages"], list
        ):
            raise ValueError("each layer needs a name and a list of packages")
    if len({layer["name"] for layer in layers}) != len(layers):
        raise ValueError("layer names must be unique")
    return layers


def analyze(tree, nodes, witnesses, unresolved, rules):
    names = sorted(nodes)
    edges = {name: [] for name in names}
    for source, dest in sorted(witnesses):
        edges[source].append(dest)
    groups = components(names, edges)
    group_of = {name: i for i, group in enumerate(groups) for name in group}
    depth, paths, called = {}, {}, set()
    for i, group in enumerate(groups):
        below = {group_of[t] for n in group for t in edges[n]} - {i}
        depth[i] = 1 + max((depth[b] for b in below), default=-1)
        paths[i] = sum(paths[b] for b in below) or 1
        called |= below

    def edge(source, dest):
        seen = sorted(witnesses[source, dest])
        path, line, spec = seen[0]
        witness = f"{path}:{line}"
        return {
            "from": source,
            "to": dest,
            "imports": len(seen),
            "witness": witness,
            "specifier": spec,
        }

    cycles = []
    for group in sorted(g for g in groups if len(g) > 1):
        inner = [edge(s, d) for s in group for d in edges[s] if d in group]
        inner.sort(key=lambda e: (e["imports"], e["from"], e["to"]))
        cycles.append({"packages": group, "edges": inner})

    declared, inversions, unassigned, unused = {}, [], [], []
    if rules is not None:
        used = set()
        for name in names:
            for rank, layer in enumerate(rules):
                hit = [p for p in layer["packages"] if fnmatchcase(name, p)]
                if hit:
                    declared[name] = rank
                    used |= {(rank, p) for p in hit}
                    break
            else:
                unassigned.append(name)
        for rank, layer in enumerate(rules):
            for pattern in layer["packages"]:
                if (rank, pattern) not in used:
                    unused.append(f"{layer['name']}: {pattern}")
        for source, dest in sorted(witnesses):
            if source in declared and dest in declared:
                if declared[dest] < declared[source]:
                    item = edge(source, dest)
                    item["from_layer"] = rules[declared[source]]["name"]
                    item["to_layer"] = rules[declared[dest]]["name"]
                    inversions.append(item)

    fan_in = Counter(dest for _, dest in witnesses)
    packages = []
    for name in names:
        item = {
            "name": name,
            "depth": depth[group_of[name]],
            "files": nodes[name],
            "fan_in": fan_in[name],
            "fan_out": len(edges[name]),
        }
        if name in declared:
            item["layer"] = rules[declared[name]]["name"]
        packages.append(item)
    packages.sort(key=lambda p: (-p["depth"], p["name"]))
    gaps = {
        "unsupported_files": dict(sorted(tree.unsupported.items())),
        "unresolved_imports": [f"{p}:{n} {s}" for p, n, s in unresolved],
        "other": sorted(tree.gaps),
        "test_files_skipped": tree.tests_skipped,
    }
    return {
        "summary": {
            "packages": len(names),
            "edges": len(witnesses),
            "paths": sum(paths[i] for i in range(len(groups)) if i not in called),
            "cycles": len(cycles),
            "cycle_edges": sum(len(c["edges"]) for c in cycles),
            "inversions": len(inversions) if rules is not None else None,
            "unassigned": len(unassigned) if rules is not None else None,
        },
        "packages": packages,
        "edges": [edge(s, d) for s, d in sorted(witnesses)],
        "cycles": cycles,
        "inversions": inversions,
        "unassigned": unassigned,
        "unused_patterns": unused,
        "gaps": gaps,
    }


def as_text(graph, limit):
    out = []

    def section(title, lines):
        if lines:
            out.extend(["", f"{title} ({len(lines)})"])
            out.extend(f"  {line}" for line in lines[:limit])
            if len(lines) > limit:
                more = len(lines) - limit
                out.append(f"  ... {more} more (--limit, or --format json)")

    def show(e):
        names = f"{e['from']} -> {e['to']}"
        return f"{names}  [{e['imports']} imports, {e['witness']}]"

    summary, gaps = graph["summary"], graph["gaps"]
    dirty = summary["cycles"] or summary["inversions"] or summary["unassigned"]
    out.append("STATUS: " + ("VIOLATIONS" if dirty else "CLEAN"))
    pairs = [(k, "not checked" if v is None else v) for k, v in summary.items()]
    out.append("  ".join(f"{key}={value}" for key, value in pairs))
    if summary["inversions"] is None:
        out.append("No --rules file: only cycles were checked, not layer order.")
    rows = []
    for p in graph["packages"]:
        layer = f" <{p['layer']}>" if "layer" in p else ""
        counts = f"files={p['files']} in={p['fan_in']} out={p['fan_out']}"
        rows.append(f"{p['depth']:>3}  {p['name']}{layer}  {counts}")
    section("PACKAGES by depth, 0 = imports nothing internal", rows)
    for number, cycle in enumerate(graph["cycles"], 1):
        title = (
            f"CYCLE {number}: {len(cycle['packages'])} packages, lightest edges first"
        )
        section(title, [show(e) for e in cycle["edges"]])
    ups = [
        f"{e['from_layer']} -> {e['to_layer']}: {show(e)}" for e in graph["inversions"]
    ]
    section("INVERSIONS, lower layer imports higher", ups)
    section("UNASSIGNED packages", graph["unassigned"])
    section("UNUSED rule patterns", graph["unused_patterns"])
    unsupported = [f"{ext}: {n} files" for ext, n in gaps["unsupported_files"].items()]
    section("GAP: languages not in the graph, write an --extractor", unsupported)
    section("GAP: unresolved internal imports", gaps["unresolved_imports"])
    section("GAP: other", gaps["other"])
    out.extend(["", f"Test files left out: {gaps['test_files_skipped']}"])
    return "\n".join(out)


def as_mermaid(graph, rules):
    ids = {p["name"]: f"n{i}" for i, p in enumerate(graph["packages"])}
    groups = defaultdict(list)
    for p in graph["packages"]:
        groups[p.get("layer", f"depth {p['depth']}")].append(p["name"])
    order = [layer["name"] for layer in rules or [] if layer["name"] in groups]
    order += [name for name in groups if name not in order]
    out = ["flowchart TD"]
    for i, name in enumerate(order):
        out.append(f'  subgraph g{i}["{name}"]')
        out += [f'    {ids[package]}["{package}"]' for package in groups[name]]
        out.append("  end")
    bad = {(e["from"], e["to"]) for e in graph["inversions"]}
    bad |= {(e["from"], e["to"]) for c in graph["cycles"] for e in c["edges"]}
    for e in graph["edges"]:
        arrow = "-. bad .->" if (e["from"], e["to"]) in bad else "-->"
        out.append(f"  {ids[e['from']]} {arrow} {ids[e['to']]}")
    return "\n".join(out)


def main(argv=None):
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("root", nargs="?", default=".")
    parser.add_argument("--unit", choices=("dir", "manifest"), default="dir")
    parser.add_argument("--depth", type=int, help="merge directories below this depth")
    parser.add_argument("--only", help="graph only the files below this path")
    parser.add_argument("--rules", help="JSON file with the declared layer order")
    parser.add_argument(
        "--include-tests", action="store_true", help="keep test files in the graph"
    )
    parser.add_argument(
        "--edge",
        nargs=2,
        metavar=("FROM", "TO"),
        help="list every import behind one edge",
    )
    parser.add_argument("--format", choices=("text", "json", "mermaid"), default="text")
    parser.add_argument("--limit", type=int, default=40, help="lines per text section")
    parser.add_argument(
        "--extractor",
        action="append",
        default=[],
        metavar=".EXT=PROGRAM",
        help="read one more language, or replace a built-in reader",
    )
    args = parser.parse_args(argv)
    extractors = {}
    for item in args.extractor:
        ext, equals, program = item.partition("=")
        if not (ext.startswith(".") and equals and os.path.isfile(program)):
            print(
                f"layer_graph: bad --extractor {item}: use .EXT=PROGRAM, and PROGRAM"
                " must be an existing file",
                file=sys.stderr,
            )
            return 2
        extractors[ext] = os.path.abspath(program)
    if not os.path.isdir(args.root):
        print(f"layer_graph: not a directory: {args.root}", file=sys.stderr)
        return 2
    try:
        rules = load_rules(args.rules) if args.rules else None
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f"layer_graph: bad rules file {args.rules}: {error}", file=sys.stderr)
        return 2
    try:
        tree = Tree(args.root, args.include_tests, extractors)
    except ExtractorError as error:
        print(f"layer_graph: extractor {error}", file=sys.stderr)
        return 2
    nodes, witnesses, unresolved = build(tree, args.unit, args.depth, args.only)
    if not nodes:
        seen = ", ".join(sorted(tree.unsupported)) or "none"
        message = f"no readable source files (seen: {seen}). Write an --extractor."
        print(f"layer_graph: {message}", file=sys.stderr)
        return 2
    if args.edge:
        found = sorted(witnesses.get(tuple(args.edge), ()))
        for path, line, spec in found:
            print(f"{path}:{line} {spec}")
        if not found:
            print(
                "no such edge: use two package names as the default output prints them"
            )
        return 0
    graph = analyze(tree, nodes, witnesses, unresolved, rules)
    if args.format == "json":
        print(json.dumps(graph, indent=2))
    elif args.format == "mermaid":
        print(as_mermaid(graph, rules))
    else:
        print(as_text(graph, args.limit))
    summary = graph["summary"]
    dirty = summary["cycles"] or summary["inversions"] or summary["unassigned"]
    return 1 if dirty else 0


if __name__ == "__main__":
    sys.exit(main())
