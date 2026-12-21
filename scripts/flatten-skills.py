#!/usr/bin/env python3
"""Install this marketplace's skills into harnesses that do not load Claude Code plugins.

Claude Code installs the plugins natively (`/plugin marketplace add`). Antigravity, Codex,
OpenCode, pi, omp, Cursor, Gemini CLI and other Agent Skills harnesses read plain skill
directories instead, so this script flattens every `plugins/<plugin>/skills/<skill>/`
and portable command (`openspec:setup`) into one self-contained directory per skill:

  <out>/plugins/<plugin>/   copy of each plugin with ${CLAUDE_PLUGIN_ROOT} resolved and
                            /plugin:skill references rewritten in markdown files
  <out>/skills/<name>/      one skill per directory, named <plugin>-<skill> (or <skill> when it
                            already carries the plugin name, e.g. `gh`, `openspec`),
                            relative paths made absolute, Claude-only frontmatter stripped,
                            and a tailored Harness compatibility note added when needed

Then it links each skill into the harnesses you name with --link:

  codex        ~/.codex/skills/<name>
  agents       ~/.agents/skills/<name>              (omp and other Agent Skills readers)
  omp          ~/.agents/skills/<name>              (alias for agents)
  antigravity  ~/.gemini/config/skills/<name>
  agy          ~/.gemini/config/skills/<name>       (alias for antigravity)
  opencode     ~/.config/opencode/skills/<name>
  pi           ~/.pi/agent/skills/<name>
  cursor       ~/.cursor/skills/<name>
  gemini       ~/.gemini/skills/<name>
  claude       ~/.claude/skills/<name>              (only if you prefer flat skills to plugins)

Re-run after `git pull`. It only removes what a previous run created.

Usage:
  python3 scripts/flatten-skills.py --link codex,agents
  python3 scripts/flatten-skills.py --plugins gh,audit --link antigravity
  python3 scripts/flatten-skills.py --uninstall
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
HOME = Path.home()
DEFAULT_OUT = (
    Path(os.environ.get("XDG_DATA_HOME") or HOME / ".local" / "share") / "agent-skills"
)
LINK_DIRS = {
    "codex": Path(os.environ.get("CODEX_HOME") or HOME / ".codex") / "skills",
    "agents": HOME / ".agents" / "skills",
    "omp": HOME / ".agents" / "skills",
    "antigravity": HOME / ".gemini" / "config" / "skills",
    "agy": HOME / ".gemini" / "config" / "skills",
    "opencode": Path(os.environ.get("XDG_CONFIG_HOME") or HOME / ".config")
    / "opencode"
    / "skills",
    "pi": Path(os.environ.get("PI_CODING_AGENT_DIR") or HOME / ".pi" / "agent")
    / "skills",
    "cursor": HOME / ".cursor" / "skills",
    "gemini": HOME / ".gemini" / "skills",
    "claude": Path(os.environ.get("CLAUDE_CONFIG_DIR") or HOME / ".claude") / "skills",
}
TEXT_EXT = {
    ".md",
    ".json",
    ".py",
    ".sh",
    ".js",
    ".mjs",
    ".ts",
    ".txt",
    ".yaml",
    ".yml",
    ".toml",
}
COPY_IGNORE = shutil.ignore_patterns(
    "evals", "__tests__", "__pycache__", "node_modules", ".DS_Store", "results", "*.pyc"
)
PORTABLE_COMMANDS = [("openspec", "setup")]
# Plugin commands whose skill has a different name.
COMMAND_ALIASES = {
    "/openspec:apply": "/openspec",
    "/openspec:archive": "/openspec",
    "/openspec:explore": "/openspec",
    "/openspec:propose": "/openspec",
    "/openspec:setup": "/openspec-setup",
    "/openspec:sync": "/openspec",
    "/openspec:update": "/openspec",
    "/go-time": "/workflow-go-time",
}
REL_RE = re.compile(r"(?<![\w/.])((?:\.\./)+[A-Za-z0-9_.\-/]*)")
PLUGIN_REF_RE = re.compile(
    r"(?<![\w.:/-])(/?)([a-z][a-z0-9-]*):([a-z][a-z0-9-]*)\b|(?<![\w-])/go-time\b"
)
COMPAT_RULES: list[tuple[re.Pattern[str], str]] = [
    (
        re.compile(r"Workflow\s*\("),
        "- **`Workflow(...)` calls:** this harness runs without the Claude Code workflow engine; follow the fallback steps in this skill directly using subagents or sequential steps.",
    ),
    (
        re.compile(r"\bAgent\s*\(|\bAgent\s+tool\b|\bTaskStop\b|\brun_in_background\b"),
        "- **Subagents & background execution:** map `Agent(...)` / `Agent tool` / `run_in_background` / `TaskStop` to this harness's native subagent and async task tools, or run sequentially if spawning is unavailable.",
    ),
    (
        re.compile(r"\bAskUserQuestion\b"),
        "- **User prompts:** replace `AskUserQuestion` calls by asking the operator directly in plain text.",
    ),
    (
        re.compile(r"\bTask(?:Create|Update)\b"),
        "- **Task lists:** replace `TaskCreate` / `TaskUpdate` calls with this harness's checklist tracker or concise progress updates.",
    ),
    (
        re.compile(r"\b(?:ListAgents|SendMessage)\b"),
        "- **Agent messaging:** map `ListAgents` / `SendMessage` to your harness's inter-agent messaging or Pulsar MCP tools when coordinating siblings.",
    ),
    (
        re.compile(r"\b(?:sonnet|haiku)\b"),
        "- **Model hints:** map `sonnet` / `haiku` model hints to fast or lightweight models available in this harness, or omit them to inherit the default model.",
    ),
]


def flat_name(plugin: str, skill: str) -> str:
    if skill == plugin or skill.startswith(plugin + "-"):
        return skill
    return f"{plugin}-{skill}"


def text_files(root: Path):
    for f in root.rglob("*"):
        if f.is_file() and f.suffix in TEXT_EXT:
            yield f


def copy_plugins(plugins_out: Path, selected_plugins: list[str] | None = None) -> None:
    if plugins_out.exists():
        shutil.rmtree(plugins_out)
    if selected_plugins is None:
        shutil.copytree(REPO / "plugins", plugins_out, ignore=COPY_IGNORE)
    else:
        plugins_out.mkdir(parents=True, exist_ok=True)
        for plugin in selected_plugins:
            shutil.copytree(
                REPO / "plugins" / plugin, plugins_out / plugin, ignore=COPY_IGNORE
            )
    for plugin_dir in plugins_out.iterdir():
        for f in text_files(plugin_dir):
            text = f.read_text()
            if "${CLAUDE_PLUGIN_ROOT}" in text:
                f.write_text(text.replace("${CLAUDE_PLUGIN_ROOT}", str(plugin_dir)))


def rewrite_plugin_refs(text: str, refs: dict[str, str]) -> str:
    def ref(m: re.Match) -> str:
        if m.group(2) is None:
            return COMMAND_ALIASES["/go-time"]
        slash, key = m.group(1), f"/{m.group(2)}:{m.group(3)}"
        if key in COMMAND_ALIASES:
            return slash + COMMAND_ALIASES[key][1:]
        return slash + refs[key] if key in refs else m.group(0)

    return PLUGIN_REF_RE.sub(ref, text)


def rewrite(text: str, src_file: Path, plugins_out: Path, refs: dict[str, str]) -> str:
    def rel(m: re.Match) -> str:
        token = m.group(1)
        path_part = token.split("#", 1)[0].rstrip(".,;:")
        target = Path(os.path.normpath(src_file.parent / path_part))
        if path_part and target.exists() and plugins_out in target.parents:
            return str(target) + token[len(path_part) :]
        return token

    return rewrite_plugin_refs(REL_RE.sub(rel, text), refs)


def clean_frontmatter_and_body(
    text: str, name: str, drop_keys: tuple[str, ...] = ("allowed-tools",)
) -> str:
    if not text.startswith("---"):
        return text
    end = text.find("\n---", 3)
    if end < 0:
        return text
    head_lines = text[:end].splitlines()
    out_lines: list[str] = []
    skip_block = False
    drop_set = set(drop_keys)
    for idx, line in enumerate(head_lines):
        if idx == 0:
            out_lines.append(line)
            continue
        if skip_block:
            if line == "" or line[0] in (" ", "\t", "-"):
                continue
            skip_block = False
        key = (
            line.split(":", 1)[0].strip()
            if ":" in line and not line[0].isspace()
            else None
        )
        if key == "name":
            out_lines.append(f"name: {name}")
        elif key in drop_set:
            skip_block = True
        else:
            out_lines.append(line)

    body = re.sub(r"(?m)^\$ARGUMENTS[ \t]*\n?", "", text[end + 4 :])
    notes = [note for pat, note in COMPAT_RULES if pat.search(body)]
    stripped_body = body.lstrip("\n")
    if notes and "## Harness compatibility" not in stripped_body:
        stripped_body = (
            stripped_body.rstrip()
            + "\n\n## Harness compatibility\n\n"
            + "\n".join(notes)
            + "\n"
        )
    sep = "\n\n" if stripped_body else "\n"
    return "\n".join(out_lines) + "\n---" + sep + stripped_body


def remove(path: Path) -> None:
    if path.is_symlink() or path.is_file():
        path.unlink()
    elif path.is_dir():
        shutil.rmtree(path)


def project_plugins_from_settings(project_dir: Path) -> list[str]:
    settings_path = project_dir / ".claude" / "settings.json"
    if not settings_path.is_file():
        raise SystemExit(
            f"flatten-skills: missing {settings_path} (pass --plugins to select plugins explicitly)"
        )
    data = json.loads(settings_path.read_text())
    enabled = data.get("enabledPlugins") or {}
    return sorted(
        key[: -len("@skills")]
        for key, active in enabled.items()
        if active is True and key.endswith("@skills")
    )


def uninstall_project(project_dir: Path) -> None:
    out = project_dir / ".agents" / ".skills-cache"
    skills_dir = project_dir / ".agents" / "skills"
    manifest_path = out / "manifest.json"
    if not manifest_path.exists():
        print(f"flatten-skills: nothing installed at {out}")
        return
    old = json.loads(manifest_path.read_text())
    skills_out = (out / "skills").resolve()
    removed_links = 0
    for name in old.get("projectLinks") or old.get("skills") or []:
        link = skills_dir / name
        if link.is_symlink():
            try:
                if link.resolve().parent == skills_out:
                    link.unlink()
                    removed_links += 1
            except OSError:
                pass
    remove(out)
    if (
        skills_dir.exists()
        and not skills_dir.is_symlink()
        and not any(skills_dir.iterdir())
    ):
        skills_dir.rmdir()
    print(
        f"flatten-skills: removed {len(old.get('skills', []))} skills and {removed_links} links from {project_dir}"
    )


def uninstall(out: Path) -> None:
    manifest_path = out / "manifest.json"
    if not manifest_path.exists():
        print(f"flatten-skills: nothing installed at {out}")
        return
    old = json.loads(manifest_path.read_text())
    skills_out, plugins_out = out / "skills", out / "plugins"
    removed_links = 0
    for target, names_there in (old.get("links") or {}).items():
        base = LINK_DIRS.get(target)
        if not base:
            continue
        for name in names_there:
            link = base / name
            if link.is_symlink() and Path(os.readlink(link)).parent == skills_out:
                link.unlink()
                removed_links += 1
    remove(skills_out)
    remove(plugins_out)
    manifest_path.unlink(missing_ok=True)
    if out.exists() and not any(out.iterdir()):
        out.rmdir()
    print(
        f"flatten-skills: removed {len(old.get('skills', []))} skills and {removed_links} links from {out}"
    )


def all_plugin_refs() -> dict[str, str]:
    refs = {
        f"/{p.parent.parent.parent.name}:{p.parent.name}": flat_name(
            p.parent.parent.parent.name, p.parent.name
        )
        for p in sorted((REPO / "plugins").glob("*/skills/*/SKILL.md"))
    }
    for plugin, cmd in PORTABLE_COMMANDS:
        if (REPO / "plugins" / plugin / "commands" / f"{cmd}.md").is_file():
            refs[f"/{plugin}:{cmd}"] = flat_name(plugin, cmd)
    return refs


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument(
        "--out", type=Path, default=None, help=f"output root (default {DEFAULT_OUT})"
    )
    ap.add_argument(
        "--link", default="", help=f"comma-separated: {','.join(LINK_DIRS)}"
    )
    ap.add_argument(
        "--project",
        type=Path,
        default=None,
        help="project root: flatten .claude/settings.json @skills plugins into .agents/skills/",
    )
    ap.add_argument(
        "--plugins",
        default="",
        help="comma-separated plugin names (default: all, or enabled @skills in --project)",
    )
    ap.add_argument(
        "--uninstall",
        action="store_true",
        help="remove symlinks and files created at --out or --project",
    )
    args = ap.parse_args()
    if args.project is not None and (args.out is not None or args.link):
        ap.error("--project cannot be combined with --out or --link")

    project_dir = (
        args.project.expanduser().resolve() if args.project is not None else None
    )
    if args.uninstall:
        if project_dir is not None:
            uninstall_project(project_dir)
        else:
            uninstall((args.out or DEFAULT_OUT).expanduser().resolve())
        return

    out = (
        (project_dir / ".agents" / ".skills-cache")
        if project_dir is not None
        else (args.out or DEFAULT_OUT).expanduser().resolve()
    )

    links = [x for x in args.link.split(",") if x]
    unknown = set(links) - set(LINK_DIRS)
    if unknown:
        ap.error(f"unknown --link target(s): {', '.join(sorted(unknown))}")

    available_plugins = sorted(
        p.name for p in (REPO / "plugins").iterdir() if p.is_dir()
    )
    if args.plugins:
        selected_plugins = [x.strip() for x in args.plugins.split(",") if x.strip()]
    elif project_dir is not None:
        selected_plugins = project_plugins_from_settings(project_dir)
    else:
        selected_plugins = None

    if selected_plugins is not None:
        unknown_plugins = set(selected_plugins) - set(available_plugins)
        if unknown_plugins:
            ap.error(f"unknown --plugins name(s): {', '.join(sorted(unknown_plugins))}")

    if project_dir is not None:
        project_skills_dir = project_dir / ".agents" / "skills"
        if project_skills_dir.is_symlink():
            raise SystemExit(
                f"flatten-skills: {project_skills_dir} is a symlink (cannot hold managed @skills links alongside .claude/skills); replace it with a real directory"
            )
        if selected_plugins == []:
            uninstall_project(project_dir)
            return

    plugins_out, skills_out = out / "plugins", out / "skills"
    manifest_path = out / "manifest.json"
    old = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}

    copy_plugins(plugins_out, selected_plugins)
    skills: list[tuple[Path, str, tuple[str, ...]]] = [
        (sdir, flat_name(sdir.parent.parent.name, sdir.name), ("allowed-tools",))
        for sdir in sorted(p.parent for p in plugins_out.glob("*/skills/*/SKILL.md"))
    ]
    cmd_entries: list[tuple[Path, str]] = []
    for plugin, cmd in PORTABLE_COMMANDS:
        cmd_file = plugins_out / plugin / "commands" / f"{cmd}.md"
        if cmd_file.is_file():
            cmd_entries.append((cmd_file, flat_name(plugin, cmd)))
    names = [n for _, n, _ in skills] + [n for _, n in cmd_entries]
    dupes = sorted({n for n in names if names.count(n) > 1})
    if dupes:
        raise SystemExit(f"name collision after flattening: {dupes}")
    refs = all_plugin_refs()

    for f in plugins_out.rglob("*.md"):
        if f.is_file():
            text = f.read_text()
            new = rewrite_plugin_refs(text, refs)
            if new != text:
                f.write_text(new)

    # Clear only what this script made before; other entries in skills/ are left alone.
    skills_out.mkdir(parents=True, exist_ok=True)
    for name in set(old.get("skills", [])) | set(names):
        remove(skills_out / name)
    for sdir, name, drop_keys in skills:
        dest = skills_out / name
        shutil.copytree(sdir, dest)
        for f in text_files(dest):
            text = f.read_text()
            new = rewrite(text, sdir / f.relative_to(dest), plugins_out, refs)
            if f == dest / "SKILL.md":
                new = clean_frontmatter_and_body(new, name, drop_keys)
            if new != text:
                f.write_text(new)
    for cmd_file, name in cmd_entries:
        dest = skills_out / name
        dest.mkdir(parents=True, exist_ok=True)
        new = rewrite(cmd_file.read_text(), cmd_file, plugins_out, refs)
        new = clean_frontmatter_and_body(
            new, name, ("allowed-tools", "category", "tags")
        )
        (dest / "SKILL.md").write_text(new)

    linked: dict[str, list[str]] = {}
    active_dirs = {Path(os.path.abspath(LINK_DIRS[t])) for t in links}
    for target, names_there in (old.get("links") or {}).items():
        base = LINK_DIRS.get(target)
        for name in names_there:
            link = base / name if base else None
            if (
                link
                and link.is_symlink()
                and Path(os.readlink(link)).parent == skills_out
            ):
                if Path(os.path.abspath(base)) not in active_dirs or name not in names:
                    link.unlink()
    seen_targets: set[Path] = set()
    for target in links:
        base = LINK_DIRS[target]
        abs_base = Path(os.path.abspath(base))
        if abs_base in seen_targets:
            continue
        seen_targets.add(abs_base)
        if base.is_symlink() and base.resolve() == skills_out:
            continue  # the whole directory already points here
        base.mkdir(parents=True, exist_ok=True)
        done = []
        for name in names:
            link = base / name
            if link.is_symlink():
                link.unlink()
            elif link.exists():
                print(f"  ! {target}: {link} exists and is not a link; skipped")
                continue
            link.symlink_to(skills_out / name)
            done.append(name)
        linked[target] = done

    project_links: list[str] = []
    if project_dir is not None:
        project_skills_dir = project_dir / ".agents" / "skills"
        project_skills_dir.mkdir(parents=True, exist_ok=True)
        for name in set(old.get("projectLinks") or []):
            if name not in names:
                link = project_skills_dir / name
                if link.is_symlink():
                    try:
                        if link.resolve().parent == skills_out.resolve():
                            link.unlink()
                    except OSError:
                        pass
        for name in names:
            link = project_skills_dir / name
            rel_target = Path("..") / ".skills-cache" / "skills" / name
            if link.is_symlink():
                if os.readlink(link) == str(rel_target):
                    project_links.append(name)
                    continue
                if link.resolve().parent != skills_out.resolve():
                    print(f"  ! project: {link} points elsewhere; skipped")
                    continue
                link.unlink()
            elif link.exists():
                print(f"  ! project: {link} exists and is not a link; skipped")
                continue
            link.symlink_to(rel_target)
            project_links.append(name)

    manifest: dict[str, object] = {"skills": names, "links": linked}
    if project_dir is not None:
        manifest["projectLinks"] = project_links
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")
    if project_dir is not None:
        print(
            f"flatten-skills: {len(project_links)} skills -> {project_dir / '.agents' / 'skills'}"
        )
    else:
        where = f", linked into {', '.join(links)}" if links else ""
        print(f"flatten-skills: {len(names)} skills -> {skills_out}{where}")


if __name__ == "__main__":
    main()
