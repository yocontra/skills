#!/usr/bin/env python3
"""Tests for layer_graph.py. Run: python3 test_layer_graph.py"""

import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from types import SimpleNamespace

import layer_graph

SCRIPT = Path(__file__).with_name("layer_graph.py")

# A git hook exports GIT_DIR and friends. Inherited, they point `git init` at the
# caller's repository and, from a linked worktree, mark that repository as bare.
for name in [k for k in os.environ if k.startswith("GIT_")]:
    del os.environ[name]


class LayerGraphTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name) / "repo"
        self.root.mkdir()
        self.temp = Path(temp.name)

    def write(self, files):
        for name, text in files.items():
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text)

    def run_script(self, *args):
        out, err = io.StringIO(), io.StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            code = layer_graph.main([str(self.root), *args])
        return SimpleNamespace(
            returncode=code, stdout=out.getvalue(), stderr=err.getvalue()
        )

    def graph(self, *args):
        result = self.run_script("--format", "json", *args)
        self.assertIn(result.returncode, (0, 1), result.stderr)
        return result.returncode, json.loads(result.stdout)

    def edges(self, *args):
        _, graph = self.graph(*args)
        return {(e["from"], e["to"]) for e in graph["edges"]}

    def rules(self, *layers):
        path = self.temp / "layers.json"
        entries = [{"name": n, "packages": p} for n, p in layers]
        path.write_text(json.dumps({"layers": entries}))
        return str(path)

    def test_go_edges_ignore_comments_strings_tests_and_externals(self):
        self.write(
            {
                "go.mod": "module example.com/app\n",
                "main.go": 'package main\n\nimport (\n\t"fmt"\n'
                '\t// "example.com/app/fake"\n\tx "example.com/app/api"\n)\n',
                "api/api.go": 'package api\nimport "example.com/app/store"\n'
                'var s = `\nimport "example.com/app/fake"\n`\n',
                "store/store.go": "package store\n",
                "store/store_test.go": 'package store\nimport "example.com/app/api"\n',
                "fake/fake.go": "package fake\n",
            }
        )
        code, graph = self.graph()
        self.assertEqual(code, 0)
        found = [(e["from"], e["to"], e["witness"]) for e in graph["edges"]]
        self.assertEqual(
            found, [(".", "api", "main.go:6"), ("api", "store", "api/api.go:2")]
        )
        self.assertEqual({p["name"]: p["depth"] for p in graph["packages"]}["."], 2)

    def test_python_absolute_relative_and_stdlib(self):
        self.write(
            {
                "src/app/__init__.py": "",
                "src/app/web/__init__.py": "",
                "src/app/web/views.py": "import json\nfrom app.db import models\n"
                "from ..util import text\n",
                "src/app/db/__init__.py": "",
                "src/app/db/models.py": "import requests\n",
                "src/app/util/__init__.py": "",
                "src/app/util/text.py": "",
                "tools/json.py": "",
            }
        )
        self.assertEqual(
            self.edges(),
            {("src/app/web", "src/app/db"), ("src/app/web", "src/app/util")},
        )

    def test_typescript_forms_aliases_and_masking(self):
        self.write(
            {
                "tsconfig.json": '{ // c\n "compilerOptions": '
                '{"paths": {"@/*": ["./src/*"],},},\n}',
                "src/ui/a.tsx": "import {\n  x,\n} from '@/core/x'\n"
                "export * from '../lib/y.js'\n"
                "const re = /[`'\"]/\nconst s = \"require('../bad/z')\"\n"
                "// import '../bad/z'\nconst l = () => import('../lazy')\n"
                "const t = `\nimport '../bad/z'\n${s}`\nimport '../style.css'\n",
                "src/style.css": "",
                "src/core/x.ts": "import type { T } from '../types/t'\n",
                "src/lib/y.ts": "",
                "src/lazy/index.ts": "",
                "src/types/t.ts": "",
                "src/bad/z.ts": "",
            }
        )
        self.assertEqual(
            self.edges(),
            {
                ("src/ui", "src/core"),
                ("src/ui", "src/lib"),
                ("src/ui", "src/lazy"),
                ("src/core", "src/types"),
            },
        )

    def test_workspace_packages_use_manifest_units(self):
        self.write(
            {
                "package.json": '{"name": "root"}',
                "apps/web/package.json": '{"name": "web"}',
                "apps/web/src/index.ts": "import { a } from '@acme/core'\n",
                "packages/core/package.json": '{"name": "@acme/core"}',
                "packages/core/src/index.ts": "export * from './deep/a'\n",
                "packages/core/src/deep/a.ts": "",
            }
        )
        self.assertEqual(
            self.edges("--unit", "manifest"), {("apps/web", "packages/core")}
        )

    def test_rust_modules_crates_and_test_blocks(self):
        self.write(
            {
                "core/Cargo.toml": '[package]\nname = "my-core"\n',
                "core/src/lib.rs": "pub mod db; pub mod net;\n",
                "core/src/db/mod.rs": "use crate::net::{self, tcp::{Conn, Addr}};\n"
                "#[cfg(test)]\nmod tests { use crate::Root; use super::*; }\n",
                "core/src/net.rs": "pub fn f<'a>(x: &'a str) {}\n",
                "core/src/net/tcp.rs": "use super::f;\n",
                "cli/Cargo.toml": '[package]\nname = "cli"\n',
                "cli/src/main.rs": "fn main() { my_core::db::open(); }\n",
            }
        )
        self.assertEqual(
            self.edges(),
            {("core/src/db", "core/src/net"), ("cli/src", "core/src/db")},
        )

    def test_swift_package_targets_and_types_without_imports(self):
        self.write(
            {
                "Package.swift": 'let package = Package(name: "P", targets: [\n'
                '.target(name: "Core", path: "Core"),\n'
                '.target(name: "App", dependencies: [.target(name: "Core")]),\n'
                '.testTarget(name: "AppTests")])\n',
                "Core/Model/User.swift": "public struct User { enum Kind {} }\n"
                "private struct Hidden {}\n",
                "Core/Store/Store.swift": "// Screen\nclass Store { let u: User }\n",
                "Sources/App/Main.swift": "import Core\nimport SwiftUI\n"
                'let s = "Row"\nlet x = Store()\nlet h: Hidden\n',
                "Sources/App/Views/Row.swift": "struct Row {}\nstruct Screen {}\n",
                "Tests/AppTests/T.swift": "import Core\nlet x: User\n",
            }
        )
        self.assertEqual(
            self.edges(),
            {("Core/Store", "Core/Model"), ("Sources/App", "Core/Store")},
        )
        self.assertEqual(self.edges("--unit", "manifest"), {("Sources/App", "Core")})

    def test_swift_computed_target_names_and_platform_variants(self):
        self.write(
            {
                "Package.swift": 'let p = Package(name: "P", targets: names.map {\n'
                '.target(name: $0, path: "Sources/\\($0)") })\n',
                "Sources/Kit/IOS/V.swift": "public struct Leaf {}\n",
                "Sources/Kit/Mac/V.swift": "public struct Leaf {}\n",
                "Sources/Host/H.swift": "import Kit\nlet v = Leaf()\n",
            }
        )
        _, graph = self.graph("--unit", "manifest")
        found = [(e["from"], e["to"]) for e in graph["edges"]]
        self.assertEqual(found, [("Sources/Host", "Sources/Kit")])
        self.assertEqual(graph["gaps"]["unresolved_imports"], [])
        gaps = self.graph()[1]["gaps"]["unresolved_imports"]
        self.assertEqual(gaps, ["Sources/Host/H.swift:2 Leaf (declared in 2 packages)"])

    def test_swift_xcode_project_finds_a_cycle_and_ambiguous_types(self):
        self.write(
            {
                "App.xcodeproj/project.pbxproj": "",
                "App/UI/View.swift": "struct Panel { let a: Api; let d: Dup }\n",
                "App/Net/Api.swift": "class Api { var p: Panel? }\n",
                "App/X/D.swift": "struct Dup {}\n",
                "App/Y/D.swift": "struct Dup {}\n",
            }
        )
        _, graph = self.graph()
        self.assertEqual(graph["cycles"][0]["packages"], ["App/Net", "App/UI"])
        gaps = graph["gaps"]["unresolved_imports"]
        self.assertEqual(gaps, ["App/UI/View.swift:1 Dup (declared in 2 packages)"])

    def test_java_and_kotlin(self):
        self.write(
            {
                "app/build.gradle.kts": "",
                "app/src/main/java/a/ui/Main.kt": "package a.ui\n\n"
                "import a.db.Dao.Row\nimport a.util.trim as t\n"
                "import a.ui.R\nimport android.os.Bundle\nimport a.db.Gone\n"
                "import a.util.Mode\nimport a.util.Hook\nimport a.util.size\n",
                "core/build.gradle": "",
                "core/src/main/java/a/db/Dao.java": "package a.db;\n"
                "import java.util.*;\npublic class Dao { static class Row {} }\n",
                "core/src/main/java/a/util/Text.kt": "package a.util\n"
                "fun String.trim(): String = this\nenum class Mode { A }\n"
                "fun interface Hook { fun run() }\nval String.size: Int get() = 1\n",
                "core/src/test/java/a/db/DaoTest.java": "package a.db;\n",
            }
        )
        base, core = "app/src/main/java/a/ui", "core/src/main/java/a"
        self.assertEqual(self.edges(), {(base, core + "/db"), (base, core + "/util")})
        self.assertEqual(self.edges("--unit", "manifest"), {("app", "core")})
        gaps = self.graph()[1]["gaps"]["unresolved_imports"]
        self.assertEqual(gaps, [base + "/Main.kt:7 a.db.Gone"])

    def test_c_includes(self):
        self.write(
            {
                "src/main.c": '#include <stdio.h>\n#include "net/sock.h"\n'
                '#include "clang/AST.h"\n#include <pub.h>\n// #include "bad/b.h"\n#include "config.h"\n',
                "src/net/sock.h": '#include "../util/u.h"\n',
                "src/util/u.h": "",
                "include/pub.h": "",
                "src/bad/b.h": "",
            }
        )
        self.assertEqual(
            self.edges(),
            {("src", "src/net"), ("src", "include"), ("src/net", "src/util")},
        )
        gaps = self.graph()[1]["gaps"]["unresolved_imports"]
        self.assertEqual(gaps, ["src/main.c:6 config.h"])

    def test_csharp_uses_types_not_only_namespaces(self):
        self.write(
            {
                "Web/Home.cs": "using System;\nusing Acme.Data;\n"
                "namespace Acme.Web { class Home { Repo r; Order o; } }\n",
                "Data/Repo.cs": "namespace Acme.Data;\npublic class Repo {}\n",
                "Orders/Order.cs": "namespace Acme.Orders;\nclass Order {}\n",
            }
        )
        self.assertEqual(self.edges(), {("Web", "Data")})

    def test_dart_php_and_vue(self):
        self.write(
            {
                "pubspec.yaml": "name: shop\n",
                "lib/ui/a.dart": "import 'package:shop/db/b.dart';\n"
                "import 'dart:io';\nimport '../util/c.dart';\n",
                "lib/db/b.dart": "",
                "lib/util/c.dart": "",
                "php/Http/C.php": "<?php\nnamespace App\\Http;\n"
                "use App\\Models\\{User, Post as P};\nclass C { use Thing; }\n",
                "php/Models/User.php": "<?php\nnamespace App\\Models;\nclass User {}\n",
                "php/Models/Post.php": "<?php\nnamespace App\\Models;\n"
                "final class Post {}\n",
                "web/A.vue": "<template>\n<p>don't</p>\n</template>\n"
                "<script setup>\nimport B from './parts/B.vue'\n</script>\n",
                "web/parts/B.vue": "<script>\n</script>\n",
            }
        )
        _, graph = self.graph()
        found = {(e["from"], e["to"], e["witness"]) for e in graph["edges"]}
        self.assertEqual(
            found,
            {
                ("lib/ui", "lib/db", "lib/ui/a.dart:1"),
                ("lib/ui", "lib/util", "lib/ui/a.dart:3"),
                ("php/Http", "php/Models", "php/Http/C.php:3"),
                ("web", "web/parts", "web/A.vue:5"),
            },
        )

    def extractor(self, body):
        path = self.temp / "extract.py"
        path.write_text(
            "import json, os, re, sys\n"
            "def emit(**r): print(json.dumps(r))\n"
            "for f in sys.stdin.read().split():\n"
            "  for n, l in enumerate(open(f), 1):\n"
            "    m = re.search(r\"require_relative '(.+)'\", l)\n"
            "    if m:\n"
            "      t = os.path.normpath(os.path.dirname(f) + '/' + m[1]) + '.rb'\n"
            f"      {body}\n"
        )
        return f".rb={path}"

    def test_extractor_adds_a_language(self):
        self.write({"a/x.rb": "\nrequire_relative '../b/y'\n", "b/y.rb": ""})
        good = self.extractor("emit(**{'from': f}, line=n, spec=m[1], to=t)")
        code, graph = self.graph("--extractor", good)
        self.assertEqual(code, 0)
        found = [(e["from"], e["to"], e["witness"]) for e in graph["edges"]]
        self.assertEqual(found, [("a", "b", "a/x.rb:2")])
        self.assertEqual(graph["gaps"]["unsupported_files"], {})

    def test_extractor_cannot_invent_edges(self):
        self.write({"a/x.rb": "require_relative '../b/y'\n", "b/y.rb": ""})
        bad = {
            "is not at": "emit(**{'from': f}, line=n, spec='made_up', to=t)",
            "no such path": "emit(**{'from': f}, line=n, spec=m[1], to='c/z.rb')",
            "different output": "emit(**{'from': f}, line=n, spec=m[1], to=t,"
            " x=os.getpid())",
            "bad record": "print('a -> b')",
        }
        for message, body in bad.items():
            result = self.run_script("--extractor", self.extractor(body))
            self.assertEqual(result.returncode, 2, message)
            self.assertIn(message, result.stderr)

    def cycle(self):
        self.write(
            {
                "a/__init__.py": "import b\n",
                "b/__init__.py": "import c\n",
                "c/__init__.py": "import a\n",
                "d/__init__.py": "import a\n",
            }
        )

    def test_cycle_is_a_violation_without_rules(self):
        self.cycle()
        code, graph = self.graph()
        self.assertEqual(code, 1)
        self.assertEqual([c["packages"] for c in graph["cycles"]], [["a", "b", "c"]])
        self.assertIsNone(graph["summary"]["inversions"])

    def test_rules_find_inversions_in_an_acyclic_graph(self):
        self.write({"db/__init__.py": "import ui\n", "ui/__init__.py": ""})
        self.assertEqual(self.graph()[0], 0)
        code, graph = self.graph("--rules", self.rules(("ui", ["ui"]), ("db", ["db"])))
        self.assertEqual(code, 1)
        self.assertEqual(graph["inversions"][0]["witness"], "db/__init__.py:1")
        good = self.rules(("db", ["db"]), ("ui", ["ui"]))
        self.assertEqual(self.graph("--rules", good)[0], 0)

    def test_unassigned_package_fails_and_unused_pattern_is_listed(self):
        self.write({"a/__init__.py": "", "b/__init__.py": ""})
        code, graph = self.graph("--rules", self.rules(("top", ["a", "gone"])))
        self.assertEqual(code, 1)
        self.assertEqual(graph["unassigned"], ["b"])
        self.assertEqual(graph["unused_patterns"], ["top: gone"])

    def test_paths_count_drops_when_an_edge_goes(self):
        self.write(
            {
                "a/__init__.py": "import b\nimport c\n",
                "b/__init__.py": "import d\n",
                "c/__init__.py": "import d\n",
                "d/__init__.py": "",
            }
        )
        self.assertEqual(self.graph()[1]["summary"]["paths"], 2)
        self.write({"a/__init__.py": "import b\n", "b/__init__.py": "import c\n"})
        self.assertEqual(self.graph()[1]["summary"]["paths"], 1)

    def test_output_is_byte_identical(self):
        self.cycle()
        for style in ("text", "json", "mermaid"):
            command = [sys.executable, str(SCRIPT), str(self.root), "--format", style]
            runs = set()
            for seed in "123":  # set order changes with the hash seed
                env = {**os.environ, "PYTHONHASHSEED": seed}
                runs.add(subprocess.run(command, capture_output=True, env=env).stdout)
            self.assertEqual(len(runs), 1, style)

    def test_gaps_are_reported(self):
        self.write(
            {
                "a/x.ts": "import './missing'\nimport(name)\n",
                "a/bad.py": "def (:\n",
                "lib/app.rb": "require 'x'\n",
            }
        )
        gaps = self.graph()[1]["gaps"]
        self.assertEqual(gaps["unsupported_files"], {".rb": 1})
        self.assertEqual(
            gaps["unresolved_imports"],
            ["a/x.ts:1 ./missing", "a/x.ts:2 import(<computed>)"],
        )
        self.assertIn("a/bad.py", gaps["other"][0])

    def test_hidden_and_vendored_directories_are_left_out_in_git(self):
        self.write({"a/x.py": "", ".tools/y.py": "", "vendor/z/z.go": "package z\n"})
        subprocess.run(["git", "init", "-q", str(self.root)], check=True)
        self.assertEqual([p["name"] for p in self.graph()[1]["packages"]], ["a"])

    def test_only_unsupported_languages_exits_2(self):
        self.write({"app.rb": "require 'x'\n"})
        result = self.run_script()
        self.assertEqual(result.returncode, 2)
        self.assertIn("--extractor", result.stderr)

    def test_bad_rules_exit_2(self):
        self.write({"a/__init__.py": ""})
        bad = self.temp / "bad.json"
        bad.write_text('{"layers": [{"name": "x"}]}')
        self.assertEqual(self.run_script("--rules", str(bad)).returncode, 2)

    def test_edge_lists_every_import(self):
        self.write(
            {"a/x.py": "import b\n", "a/y.py": "import b\n", "b/__init__.py": ""}
        )
        out = self.run_script("--edge", "a", "b").stdout
        self.assertEqual(out, "a/x.py:1 b\na/y.py:1 b\n")


if __name__ == "__main__":
    unittest.main()
