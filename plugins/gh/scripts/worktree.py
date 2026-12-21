#!/usr/bin/env python3
"""Seed linked git worktrees so their ignored installs cost little disk.

Worktree creation, removal and pruning are `git twig`'s job (see the worktree
skill). This helper covers what twig deliberately does not copy: ignored files.
On APFS a clone (clonefile(2)) shares blocks with its source until one side
writes, so `seed` clones what the main checkout already has instead of copying
it:

  * tracked files of 64 KiB or more whose bytes match the main checkout's copy
    (a model file, a fixture, a vendored binary). A twig-created worktree has
    already shared these, so this mainly covers worktrees Git created;
  * every gitignored node_modules/ whose lockfile (package-lock.json or
    pnpm-lock.yaml) is byte-identical to the main checkout's, and which npm's
    or pnpm's own install record shows is a finished install of exactly that
    lockfile, so it needs no `npm ci` (which would delete it).

Left alone on purpose: .venv/ (`uv sync` already clones from the one shared uv
cache, and a cloned venv carries the main checkout's paths in its shebangs and
editable installs) and .mypy_cache/ (measured: mypy rewrote the whole cloned
cache, so it saved nothing and ran slower). Off macOS, or across volumes,
nothing is cloned.

Subcommands:
  seed <worktree>              seed an existing linked worktree.
  audit                        report worktrees outside `.claude/worktrees/`,
                               unregistered directories there, and missing
                               registrations. Read-only.

seed-hook.sh, the plugin's PreToolUse hook, runs `seed` once per worktree on
the first shell or file tool call made inside it, which covers worktrees Claude
Code creates itself (`isolation: "worktree"`, `--worktree`) and twig-created
worktrees under `.worktrees/` and `.claude/worktrees/`.
"""

from __future__ import annotations

import ctypes
import errno
import filecmp
import json
import os
import stat
import subprocess
import sys
import time
from pathlib import Path

MIN_CLONE_BYTES = 64 << 10
# Lockfiles a node_modules/ can belong to. Only npm and pnpm leave a record in
# node_modules/ of the lockfile they installed (see install_matches), so a
# yarn or bun tree is never cloned.
LOCKFILES = (
    "package-lock.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "bun.lock",
    "bun.lockb",
)
# In the worktree's git dir: the marker once it is seeded (seed-hook.sh checks
# it), the lock while it is being seeded.
SEEDED_MARKER = "gh-worktree-seeded"
SEEDING_LOCK = "gh-worktree-seeding"


def log(msg: str) -> None:
    print(f"worktree: {msg}", file=sys.stderr)


def git(*args: str, cwd: Path | str, check: bool = True) -> str:
    proc = subprocess.run(
        ["git", *args],
        cwd=cwd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    if check and proc.returncode != 0:
        raise SystemExit(
            f"worktree: git {' '.join(args)} failed in {cwd}:\n{proc.stderr.strip()}"
        )
    return proc.stdout


def worktrees(repo: Path | str) -> list[dict[str, str]]:
    """`git worktree list --porcelain` as one dict per worktree; the first is the main one."""
    out = []
    for block in git("worktree", "list", "--porcelain", cwd=repo).split("\n\n"):
        entry = {}
        for line in block.splitlines():
            key, _, value = line.partition(" ")
            entry[key] = value
        if "worktree" in entry:
            out.append(entry)
    return out


def main_checkout(repo: Path | str) -> Path | None:
    """The main working tree of the repo, even from a linked worktree; None for a bare repo."""
    first = worktrees(repo)[0]
    return None if "bare" in first else Path(first["worktree"])


def inside(path: Path, root: Path) -> bool:
    """Whether path, with every symlink resolved, is still under root."""
    return path.resolve().is_relative_to(root.resolve())


# --- cloning -----------------------------------------------------------------


class Cloner:
    """clonefile(2) on macOS. Stops for good the first time the volume cannot clone."""

    def __init__(self) -> None:
        self.reason = ""
        self._fn = None
        if sys.platform != "darwin":
            self.reason = "not macOS, so no clonefile(2)"
            return
        fn = ctypes.CDLL("libc.dylib", use_errno=True).clonefile
        fn.argtypes = (ctypes.c_char_p, ctypes.c_char_p, ctypes.c_uint32)
        fn.restype = ctypes.c_int
        self._fn = fn

    def clone(self, src: Path, dst: Path) -> bool:
        """Clone src (a file or a directory tree) to dst, which must not exist."""
        if self._fn is None or self.reason:
            return False
        if self._fn(os.fsencode(src), os.fsencode(dst), 0) == 0:
            return True
        err = ctypes.get_errno()
        if err in (errno.ENOTSUP, errno.EXDEV, errno.ENOSYS):
            self.reason = f"cannot clone {src} to {dst}: {os.strerror(err)}"
            return False
        raise OSError(err, f"clonefile {src} -> {dst}: {os.strerror(err)}")


def staging_for(dst: Path) -> Path:
    return dst.with_name(f".{dst.name}.clone-{os.getpid()}")


def file_id(st: os.stat_result) -> tuple[int, int, int, int]:
    """What changes when anything writes or replaces a file."""
    return (st.st_ino, st.st_size, st.st_mtime_ns, st.st_ctime_ns)


def remove_tree(p: Path) -> None:
    if p.is_dir() and not p.is_symlink():
        subprocess.run(["rm", "-rf", str(p)], check=True)
    elif p.exists() or p.is_symlink():
        p.unlink()


# --- seeding -----------------------------------------------------------------


def index_blobs(repo: Path) -> dict[str, tuple[str, str]]:
    """path -> (mode, blob) for every regular file in repo's index."""
    out: dict[str, tuple[str, str]] = {}
    for entry in git("ls-files", "-s", "-z", cwd=repo).split("\0"):
        if not entry:
            continue
        meta, path = entry.split("\t", 1)
        mode, blob, _stage = meta.split(" ")
        if mode in ("100644", "100755"):
            out[path] = (mode, blob)
    return out


def seed_tracked(cloner: Cloner, main: Path, wt: Path) -> tuple[int, int]:
    main_index = index_blobs(main)
    count = size = 0
    for path, entry in index_blobs(wt).items():
        if main_index.get(path) != entry:
            continue
        src, dst = main / path, wt / path
        try:
            st = dst.lstat()
            src_st = src.lstat()
        except FileNotFoundError:
            continue  # outside a sparse checkout, or deleted in the main checkout
        # The mode too: the clone takes the main copy's, and an uncommitted chmod
        # there would show up as a change in the worktree.
        if (
            st.st_size < MIN_CLONE_BYTES
            or (src_st.st_size, src_st.st_mode) != (st.st_size, st.st_mode)
            or not stat.S_ISREG(src_st.st_mode)
        ):
            continue
        staging = staging_for(dst)
        if not cloner.clone(src, staging):
            break
        # Same blob in both indexes, but the main checkout's copy may carry
        # uncommitted edits, or change while this runs. Compare the clone, a
        # point-in-time snapshot of one file, and keep it only if it is
        # byte-identical, and only if nothing wrote the worktree copy meanwhile
        # (another agent, a git checkout): its identity must still be the one
        # read before the compare.
        try:
            if filecmp.cmp(staging, dst, shallow=False) and file_id(
                dst.lstat()
            ) == file_id(st):
                os.replace(staging, dst)
                count += 1
                size += st.st_size
        finally:
            if staging.exists():
                staging.unlink()
    if count:
        # The clones are new files to git; refresh the index so `git status` stays cheap.
        git("update-index", "-q", "--refresh", cwd=wt, check=False)
    return count, size


def ignored_node_modules(main: Path) -> list[Path]:
    """Every gitignored node_modules/ in the main checkout. Git collapses ignored
    directories, so this never walks into one, nor into nested worktrees."""
    out = git(
        "ls-files",
        "-z",
        "--others",
        "--ignored",
        "--exclude-standard",
        "--directory",
        cwd=main,
    )
    rels = (Path(p.rstrip("/")) for p in out.split("\0") if p)
    return [r for r in rels if r.name == "node_modules"]


def lockfile_for(root: Path, rel_dir: Path) -> Path | None:
    """The nearest lockfile at or above that directory (a workspace member uses the root's)."""
    for d in (rel_dir, *rel_dir.parents):
        for name in LOCKFILES:
            if (root / d / name).is_file():
                return d / name
    return None


def install_record(repo: Path, lock: Path) -> Path:
    """The record npm or pnpm writes into repo's node_modules/ next to lock at the end of an install."""
    name = ".pnpm/lock.yaml" if lock.name == "pnpm-lock.yaml" else ".package-lock.json"
    return repo / lock.parent / "node_modules" / name


def install_matches(repo: Path, lock: Path) -> bool:
    """Whether repo's node_modules/ next to lock is a finished install of exactly that lockfile.

    Lockfile bytes alone cannot say: a `git pull` moves the lockfile and leaves
    node_modules/ as the last install made it, and an install still running
    has not finished. Both npm and pnpm write their own record at the end of an
    install, so compare against that. npm: every package in
    node_modules/.package-lock.json carries the lockfile's exact entry, and
    every lockfile package is there unless optional (npm skips other
    platforms' optional builds). pnpm: node_modules/.pnpm/lock.yaml is the
    lockfile it installed. yarn and bun keep no such record, so never match."""
    record = install_record(repo, lock)
    if lock.name == "pnpm-lock.yaml":
        return record.is_file() and filecmp.cmp(record, repo / lock, shallow=False)
    if lock.name != "package-lock.json":
        return False
    try:
        pinned = json.loads((repo / lock).read_text()).get("packages", {})
        hidden = json.loads(record.read_text()).get("packages", {})
    except (OSError, ValueError):
        return False
    if any(key and pinned.get(key) != entry for key, entry in hidden.items()):
        return False
    return all(
        not key or key in hidden or entry.get("optional")
        for key, entry in pinned.items()
    )


def seed_node_modules(cloner: Cloner, main: Path, wt: Path) -> list[str]:
    seeded = []
    for rel in ignored_node_modules(main):
        src, dst = main / rel, wt / rel
        if src.is_symlink() or not src.is_dir() or dst.exists() or dst.is_symlink():
            continue
        # A committed symlink in the worktree must not carry the clone outside it.
        if not dst.parent.is_dir() or not inside(dst.parent, wt):
            continue
        lock = lockfile_for(wt, rel.parent)
        if lock is None or not (main / lock).is_file() or not inside(wt / lock, wt):
            continue
        if not filecmp.cmp(
            main / lock, wt / lock, shallow=False
        ) or not install_matches(main, lock):
            continue
        # clonefile(2) copies a directory one entry at a time, so the clone is
        # not a snapshot: an install that starts in the main checkout meanwhile
        # can leave it half old, half new. Any install adds or removes entries
        # at the top of node_modules/ and rewrites its record, so drop the clone
        # if either changed while it was taken.
        watched = install_watch(main, lock, rel)
        before = [file_id(p.lstat()) for p in watched]
        staging = staging_for(dst)
        if not cloner.clone(src, staging):
            break
        try:
            if [file_id(p.lstat()) for p in watched] != before:
                remove_tree(staging)
                continue
            os.replace(staging, dst)
        except OSError:
            remove_tree(staging)
            raise
        seeded.append(str(rel))
    return seeded


def install_watch(main: Path, lock: Path, rel: Path) -> list[Path]:
    """The paths an install in the main checkout changes: the node_modules/ being
    cloned, the install root's node_modules/, and the record install_matches reads."""
    return list(
        dict.fromkeys(
            [
                main / rel,
                main / lock.parent / "node_modules",
                install_record(main, lock),
            ]
        )
    )


def seed(wt: Path) -> None:
    """Clone what the main checkout has into the linked worktree wt, once.

    The worktree's git dir records it: a marker once seeded (seed-hook.sh
    checks it on every tool call), and a lock while seeding, so concurrent
    callers do not seed the same worktree twice. Seeding only saves disk, so a
    clone that fails is reported and the worktree stays usable."""
    wt = Path(git("rev-parse", "--show-toplevel", cwd=wt).strip())
    main = main_checkout(wt)
    if main is None or main == wt:
        log(f"{wt} is not a linked worktree with a main checkout; nothing to seed")
        return
    gitdir = Path(
        git("rev-parse", "--path-format=absolute", "--git-dir", cwd=wt).strip()
    )
    if (gitdir / SEEDED_MARKER).exists():
        return
    lock = gitdir / SEEDING_LOCK
    try:
        lock.mkdir()
    except FileExistsError:
        log(f"{wt} is being seeded by another process")
        return
    try:
        seed_unlocked(main, wt)
    finally:
        # Marked even when seeding failed, so a broken seed is not retried on every call.
        (gitdir / SEEDED_MARKER).touch()
        lock.rmdir()


def seed_unlocked(main: Path, wt: Path) -> None:
    cloner = Cloner()
    started = time.monotonic()
    parts = []
    try:
        count, size = seed_tracked(cloner, main, wt)
        parts.append(f"{count} tracked files ({size >> 20} MB)")
    except OSError as e:
        log(f"tracked files: seeding stopped: {e}")
    try:
        modules = seed_node_modules(cloner, main, wt)
        parts += modules or [
            "no node_modules (none installed from a matching lockfile)"
        ]
        if modules:
            log(
                "cloned node_modules already match the lockfile: skip `npm ci`, which deletes them"
            )
    except OSError as e:
        log(f"node_modules: seeding stopped: {e}")
    if cloner.reason:
        log(f"seeding stopped: {cloner.reason}")
    log(f"cloned from {main} in {time.monotonic() - started:.1f}s: {', '.join(parts)}")
    uv_cache = os.environ.get("UV_CACHE_DIR", "")
    if uv_cache and inside(Path(uv_cache), wt):
        log(
            f"UV_CACHE_DIR={uv_cache} is inside the worktree, so its venv shares nothing; unset it"
        )


def report_unregistered(directory: Path, registered: set[Path]) -> int:
    """Print directories under `directory` that are not registered worktrees."""
    orphans = [
        child
        for child in sorted(directory.iterdir())
        if child.is_dir() and child.resolve() not in registered
    ]
    if not orphans:
        return 0
    print(f"unregistered under {directory}:")
    for p in orphans:
        known = (
            subprocess.run(
                ["git", "rev-parse", "--git-dir"],
                cwd=p,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            ).returncode
            == 0
        )
        print(f"  {p}" + ("" if known else "  (not a git worktree)"))
    return len(orphans)


def audit() -> int:
    """Report worktrees that break the one-canonical-directory convention.

    Read-only. Prints only actionable findings: linked worktrees outside
    `.claude/worktrees/`, directories under it that Git does not know, and
    registrations whose directories are gone. Removal stays a human decision."""
    root = main_checkout(os.getcwd())
    if root is None:
        raise SystemExit("worktree: audit needs a repo with a main checkout")
    canonical = (root / ".claude/worktrees").resolve()
    entries = worktrees(root)[1:]
    registered = {Path(e["worktree"]).resolve() for e in entries if "worktree" in e}
    found = False

    if (
        canonical.is_dir()
        and subprocess.run(
            ["git", "check-ignore", "-q", ".claude/worktrees"], cwd=root
        ).returncode
        != 0
    ):
        found = True
        print(
            "not ignored: add `.claude/worktrees/` to .git/info/exclude or .gitignore"
        )

    outside = [
        e
        for e in entries
        if not Path(e["worktree"]).resolve().is_relative_to(canonical)
    ]
    if outside:
        found = True
        print(f"outside {canonical}:")
        for e in outside:
            p = Path(e["worktree"])
            branch = e.get("branch", "").removeprefix("refs/heads/") or "(detached)"
            flags = []
            if "locked" in e:
                flags.append("locked")
            if not p.is_dir():
                flags.append("missing")
            elif subprocess.run(
                ["git", "--no-optional-locks", "status", "--porcelain"],
                cwd=p,
                stdout=subprocess.PIPE,
                text=True,
            ).stdout.strip():
                flags.append("dirty")
            print(f"  {p}  {branch}" + (f"  [{', '.join(flags)}]" if flags else ""))

    if canonical.is_dir() and report_unregistered(canonical, registered):
        found = True

    legacy = root / ".worktrees"
    if legacy.is_dir() and report_unregistered(legacy, registered):
        found = True

    missing = [
        e for e in entries if "worktree" in e and not Path(e["worktree"]).is_dir()
    ]
    if missing:
        found = True
        print("missing registrations (prune after unlocking any locked one):")
        for e in missing:
            print(f"  {e['worktree']}" + ("  (locked)" if "locked" in e else ""))

    if not found:
        print(f"ok: every linked worktree is under {canonical}")
    return 0


def cli(argv: list[str]) -> int:
    cmd, rest = (argv[0], argv[1:]) if argv else ("", [])
    if cmd == "seed" and len(rest) == 1:
        seed(Path(rest[0]))
        return 0
    if cmd == "audit" and not rest:
        return audit()
    print(__doc__, file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(cli(sys.argv[1:]))
