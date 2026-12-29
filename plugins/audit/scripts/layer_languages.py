"""Import scanners for layer_graph.py: C family, C#, Dart, JVM, PHP, Swift.

Go, JavaScript, Python, and Rust name a file or a module in each import, so
layer_graph.py resolves those itself. Most languages here name a namespace or
nothing at all, so these scanners first index what every file declares.
"""

import posixpath
import re
from collections import defaultdict

C_EXTS = (".c", ".cc", ".cpp", ".cxx", ".h", ".hh", ".hpp", ".hxx", ".m", ".mm")
JVM_EXTS = (".java", ".kt", ".kts")
LANGS = {
    ".cs": "csharp",
    ".dart": "dart",
    ".php": "php",
    ".swift": "swift",
    **dict.fromkeys(C_EXTS, "c"),
    **dict.fromkeys(JVM_EXTS, "jvm"),
}

COMMENT = r"(?P<comment>//[^\n]*|/\*.*?\*/)"
CHAR = r"(?P<regex>'(?:\\.[^'\n]*|[^'\\\n])')"
NO_CHAR = r"(?P<regex>(?!))"
TRIPLE = r'""".*?"""'
QUOTED = r'"(?:\\.|[^"\\\n])*"'
SINGLE = r"'(?:\\.|[^'\\\n])*'"


def tokens(char, *strings, comment=COMMENT):
    return re.compile(rf"{comment}|{char}|(?P<str>{'|'.join(strings)})", re.S)


TOKENS = {
    "c": tokens(CHAR, r'\bR"(?P<h>\w*)\(.*?\)(?P=h)"', QUOTED),
    "csharp": tokens(CHAR, TRIPLE, r'\$?@\$?"(?:""|[^"])*"', QUOTED),
    "dart": tokens(NO_CHAR, TRIPLE, r"'''.*?'''", QUOTED, SINGLE),
    "jvm": tokens(CHAR, TRIPLE, QUOTED),
    "php": tokens(
        NO_CHAR, QUOTED, SINGLE, comment=r"(?P<comment>//[^\n]*|#[^\n]*|/\*.*?\*/)"
    ),
    "swift": tokens(NO_CHAR, r'(?P<h>#+)".*?"(?P=h)', TRIPLE, QUOTED),
}

# A declaration keyword followed by the declared name, per language.
DECLARES = {
    "csharp": r"\b(?:class|struct|interface|enum|record(?:\s+(?:class|struct))?)\s+(\w+)",
    "jvm": r"\b(?:class|interface|enum(?:\s+class)?|record|object|typealias|"
    r"(?:fun|va[lr])\s+(?!interface\b)(?:<[^>]*>\s*)?(?:[\w<>?, ]+\.)*)\s*(\w+)",
    "php": r"^[ \t]*(?:(?:abstract|final|readonly)\s+)*"
    r"(?:class|interface|trait|enum)\s+(\w+)",
    "swift": r"\b(?:class|struct|enum|protocol|actor|typealias)\s+(?!func\b|var\b|let\b)"
    r"(\w+)",
}
NAMESPACE = {
    "csharp": r"\bnamespace\s+([\w.]+)",
    "jvm": r"^\s*package\s+([\w.]+)",
    "php": r"^[^\n]*?\bnamespace\s+([\w\\]+)\s*[;{]",
}
# Android build tools generate these classes, so no source file declares them.
GENERATED = {"R", "BuildConfig"}


def top_level(text):
    """Blank everything inside brackets, except the body of a namespace block."""
    out, stack, start = [], [], 0
    for match in re.finditer(r"[{}()\[\]]", text):
        chunk = text[start : match.start()]
        hidden = any(stack)
        out.append(re.sub(r"[^\n]", " ", chunk) if hidden else chunk)
        out.append(" " if hidden else match.group())
        if match.group() in "{([":
            opens = re.search(r"\bnamespace\s+[\w.\\]+\s*$", chunk)
            stack.append(not (opens and match.group() == "{"))
        elif stack:
            stack.pop()
        start = match.end()
    out.append(re.sub(r"[^\n]", " ", text[start:]) if any(stack) else text[start:])
    return "".join(out)


class MoreLanguages:
    """Scanners mixed into layer_graph.Tree."""

    def _load_languages(self, mask):
        self._mask = mask
        self._masked = {}
        self._indexes = {}
        self._headers = defaultdict(list)
        for path in self.files:
            self._headers[posixpath.basename(path)].append(path)
        self.swift_modules = {}
        for directory in self.swift_packages:
            self._swift_targets(directory)
        self.swift_projects = {
            posixpath.dirname(d) for d in self.dirs if d.endswith(".xcodeproj")
        } | {posixpath.dirname(f) for f in self.files if f.endswith(".podspec")}

    def masked(self, path):
        if path not in self._masked:
            lang = LANGS[posixpath.splitext(path)[1]]
            self._masked[path] = self._mask(self.read(path), lang)
        return self._masked[path]

    def _index(self, lang):
        """Map namespace -> declared name -> files, for one language."""
        if lang in self._indexes:
            return self._indexes[lang]
        index = self._indexes[lang] = defaultdict(lambda: defaultdict(list))
        for path in self.sources:
            if LANGS.get(posixpath.splitext(path)[1]) != lang:
                continue
            try:
                text = self.masked(path)[0]
            except ValueError:
                continue  # build() reports this file as unparsed
            names = index[self._namespace(path, lang)]
            names[""].append(path)
            for match in re.finditer(DECLARES[lang], top_level(text), re.M):
                before = text[text.rfind("\n", 0, match.start()) + 1 : match.start()]
                private = re.search(r"\b(?:file)?private\s*$", before)
                if path not in names[match.group(1)] and not private:
                    names[match.group(1)].append(path)
        return index

    def _namespace(self, path, lang):
        if lang == "swift":
            return self._swift_scope(path)
        found = re.search(NAMESPACE[lang], self.masked(path)[0], re.M)
        return found.group(1) if found else ""

    @staticmethod
    def _declared(files):
        """One file per directory. build() decides if they are one package."""
        folders = {posixpath.dirname(f): f for f in reversed(files)}
        return tuple(sorted(folders.values()))

    def _qualified(self, lang, spec, separator, wildcard=False):
        """Resolve a.b.Type, a.b.Type.Nested, or a.b.* against the index."""
        index, parts = self._index(lang), spec.split(separator)
        if wildcard and spec in index:
            return self._declared(index[spec][""])
        for length in range(len(parts) - 1, 0, -1):
            space, name = separator.join(parts[:length]), parts[length]
            if space in index:
                files = index[space].get(name)
                if files:
                    return self._declared(files)
                return None if name in GENERATED else "?"
        return None

    def _symbols(self, path, lang, text, scopes):
        """Find uses of types that other files declare in the visible scopes.

        Needed where files in one module see each other with no import.
        """
        index, seen = self._index(lang), set(re.findall(DECLARES[lang], text, re.M))
        own = posixpath.dirname(path)
        for match in re.finditer(r"(?<![\w.])[A-Z_]\w*", text):
            name = match.group()
            if name in seen:
                continue
            seen.add(name)
            for scope in scopes:
                files = index[scope].get(name) if scope in index else None
                if files:
                    near = [f for f in files if posixpath.dirname(f) == own]
                    target = self._declared(near or files)
                    yield match.start(), name, target
                    break

    def _c(self, path, text, strings):
        pattern = r'^[ \t]*#[ \t]*(?:include|import)[ \t]*(?:"(\d+)"|<([^>\n]+)>)'
        for match in re.finditer(pattern, text, re.M):
            quoted = match.group(1) is not None
            spec = strings[int(match.group(1))] if quoted else match.group(2).strip()
            yield match.start(), spec, self._c_target(path, spec, quoted)

    def _c_target(self, path, spec, quoted):
        near = posixpath.normpath(posixpath.join(posixpath.dirname(path), spec))
        found = self.first_file([near]) if quoted else None
        if found:
            return found
        tail = posixpath.normpath(spec)
        while tail.startswith("../"):
            tail = tail[3:]
        if not quoted and "/" not in tail:
            tail = "include/" + tail
        same_name = self._headers.get(posixpath.basename(tail), [])
        files = [f for f in same_name if ("/" + f).endswith("/" + tail)]
        if files:
            # Two trees can hold the same header, so take the nearest one.
            shared = {f: len(posixpath.commonprefix([f, path])) for f in files}
            best = max(shared.values())
            return self._declared([f for f in files if shared[f] == best])
        folder = tail.split("/")[0] if "/" in tail else ""
        ours = not folder or any(("/" + d).endswith("/" + folder) for d in self.dirs)
        return "?" if quoted and ours else None

    def _dart(self, path, text, strings):
        pattern = r'^\s*(?:import|export|part)\s+"(\d+)"'
        for match in re.finditer(pattern, text, re.M):
            spec = strings[int(match.group(1))]
            if spec.startswith("package:"):
                name, _, rest = spec[len("package:") :].partition("/")
                if name not in self.dart_packages:
                    continue
                target = posixpath.join(self.dart_packages[name], "lib", rest)
            elif ":" in spec:
                continue
            else:
                target = posixpath.join(posixpath.dirname(path), spec)
            found = self.first_file([posixpath.normpath(target)])
            yield match.start(1), spec, found or "?"

    def _jvm(self, path, text, strings):
        pattern = r"^\s*import\s+(?:static\s+)?([\w.]+?)(\.\*)?(?=\s*;|\s+as\b|\s*$)"
        for match in re.finditer(pattern, text, re.M):
            spec, wildcard = match.group(1), bool(match.group(2))
            target = self._qualified("jvm", spec, ".", wildcard)
            yield match.start(1), spec, target

    def _php(self, path, text, strings):
        for match in re.finditer(r"^\s*use\s+([^;()]+);", text, re.M):
            body = re.sub(r"^(?:function|const)\s+", "", match.group(1))
            head, brace, inner = body.partition("{")
            items = inner.rstrip("} \n").split(",") if brace else body.split(",")
            for item in filter(str.strip, items):
                name = re.sub(r"\s+as\s+\w+", "", item).strip()
                spec = (head.strip() + name if brace else name).lstrip("\\")
                if "\\" in spec:
                    target = self._qualified("php", spec, "\\")
                    yield match.start(1), spec, target
        loads = r'\b(?:require|include)(?:_once)?\s*\(?\s*(?:__DIR__\s*\.\s*)?"(\d+)"'
        for match in re.finditer(loads, text):
            spec = strings[int(match.group(1))]
            near = posixpath.join(posixpath.dirname(path), spec.lstrip("/"))
            found = self.first_file([posixpath.normpath(near), spec.lstrip("/")])
            yield match.start(), spec, found or "?"

    def _csharp(self, path, text, strings):
        own = self._namespace(path, "csharp").split(".")
        scopes = [".".join(own[:n]) for n in range(len(own), 0, -1)] + [""]
        scopes += sorted(self._csharp_usings(text) | self._global_usings())
        yield from self._symbols(path, "csharp", text, scopes)

    @staticmethod
    def _csharp_usings(text, prefix=""):
        found = re.findall(
            rf"^\s*{prefix}using\s+(?:static\s+)?(?:\w+\s*=\s*)?([\w.]+)\s*;",
            text,
            re.M,
        )
        return set(found)

    def _global_usings(self):
        if "global usings" not in self._indexes:
            files = [f for f in self.sources if f.endswith(".cs")]
            found = [
                self._csharp_usings(self.masked(f)[0], r"global\s+") for f in files
            ]
            self._indexes["global usings"] = set().union(*found)
        return self._indexes["global usings"]

    def _swift_targets(self, directory):
        """Read the target names and paths that Package.swift declares."""
        manifest = posixpath.join(directory, "Package.swift")
        text, strings = self._mask(self.read(manifest), "swift")
        end = 0
        kinds = r"\.(?:target|executableTarget|macro|plugin|systemLibrary)"
        for match in re.finditer(kinds + r'\s*\(\s*name:\s*"(\d+)"', text):
            if match.start() < end:
                continue  # a dependency listed inside the previous target
            depth, end = 0, len(text)
            for bracket in re.finditer(r"[()]", text[match.start() :]):
                depth += 1 if bracket.group() == "(" else -1
                if not depth:
                    end = match.start() + bracket.end()
                    break
            name = strings[int(match.group(1))]
            path = re.search(r'\bpath:\s*"(\d+)"', text[match.start() : end])
            bases = ("Sources", "Source", "src", "srcs", "Plugins")
            places = [strings[int(path.group(1))]] if path else []
            places = places or [f"{base}/{name}" for base in bases]
            for place in places:
                home = posixpath.normpath(posixpath.join(directory, place))
                home = "" if home == "." else home
                if home in self.dirs:
                    self.swift_modules[home] = re.sub(r"\W", "_", name)
                    self.manifests.setdefault(home, {})["Package.swift"] = name
                    break

        # Targets with a computed name still follow the Sources/<name> convention.
        sources = posixpath.join(directory, "Sources")
        for home in sorted(self.dirs):
            if posixpath.dirname(home) == sources and sources not in self.swift_modules:
                name = posixpath.basename(home)
                self.swift_modules.setdefault(home, re.sub(r"\W", "_", name))
                self.manifests.setdefault(home, {}).setdefault("Package.swift", name)

    def _swift_scope(self, path):
        """The module that sees this file: a package target, or an Xcode project."""
        folder = path
        while folder:
            folder = posixpath.dirname(folder)
            if folder in self.swift_modules:
                return folder
            if folder in self.swift_projects:
                break
        return "project:" + folder

    def _swift(self, path, text, strings):
        homes = defaultdict(list)
        for home, name in sorted(self.swift_modules.items()):
            homes[name].append(home)
        imported = {}
        kinds = r"(?:(?:class|struct|enum|protocol|typealias|func|let|var)\s+)?"
        for match in re.finditer(rf"\bimport\s+{kinds}(\w+)", text):
            for home in homes.get(match.group(1), []):
                imported.setdefault(home, (match.start(), match.group(1)))
        own = self._swift_scope(path)
        reached = set()
        for offset, name, target in self._symbols(
            path, "swift", text, [own, *imported]
        ):
            reached.add(self._swift_scope(target[0]))
            yield offset, name, target
        for home, (offset, name) in imported.items():
            files = self._index("swift").get(home, {}).get("")
            if home not in reached and home != own and files:
                yield offset, name, min(files, key=lambda f: (f.count("/"), f))
