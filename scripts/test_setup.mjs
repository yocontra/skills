#!/usr/bin/env node
/**
 * Unit and integration tests for scripts/setup.mjs.
 * Run: node --test scripts/test_setup.mjs
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	accessSync,
	chmodSync,
	constants,
	existsSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const SETUP_SCRIPT = join(REPO_ROOT, "scripts", "setup.mjs");
const PACKAGE_JSON = join(REPO_ROOT, "package.json");
const MARKETPLACE_JSON = join(REPO_ROOT, ".claude-plugin", "marketplace.json");

function isolatedEnv(home, extraPath = "") {
	const clean = {};
	for (const [k, v] of Object.entries(process.env)) {
		if (
			[
				"CODEX_HOME",
				"CLAUDE_CONFIG_DIR",
				"XDG_CONFIG_HOME",
				"XDG_DATA_HOME",
				"PI_CODING_AGENT_DIR",
			].includes(k)
		) {
			continue;
		}
		clean[k] = v;
	}
	clean.HOME = home;
	const sysDirs = ["/usr/bin", "/bin", "/opt/homebrew/bin", "/usr/local/bin"];
	const nodeDir = resolve(process.execPath, "..");
	const basePath = [...new Set([nodeDir, ...sysDirs])].join(":");
	clean.PATH = extraPath ? `${extraPath}:${basePath}` : basePath;
	return clean;
}

function runSetup(args, { home, extraPath = "" }) {
	return spawnSync(process.execPath, [SETUP_SCRIPT, ...args], {
		encoding: "utf8",
		env: isolatedEnv(home, extraPath),
	});
}

function withTempFixture(fn) {
	const root = mkdtempSync(join(tmpdir(), "skills-setup-test-"));
	const home = join(root, "home");
	const out = join(root, "out");
	mkdirSync(home, { recursive: true });
	try {
		return fn({ root, home, out });
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
}

function writeShim(binDir, name, scriptBody) {
	mkdirSync(binDir, { recursive: true });
	const target = join(binDir, name);
	writeFileSync(target, scriptBody);
	chmodSync(target, 0o755);
	return target;
}

test("help and list output all plugins", () => {
	withTempFixture(({ home }) => {
		const help = runSetup(["--help"], { home });
		assert.equal(help.status, 0);
		assert.match(help.stdout, /Usage:/);
		assert.match(help.stdout, /--client <name>/);

		const marketplace = JSON.parse(readFileSync(MARKETPLACE_JSON, "utf8"));
		const listed = runSetup(["list"], { home });
		assert.equal(listed.status, 0);
		assert.match(
			listed.stdout,
			new RegExp(`${marketplace.plugins.length} plugins total\\.`),
		);
		for (const plugin of marketplace.plugins) {
			assert.ok(listed.stdout.includes(plugin.name), `missing ${plugin.name}`);
		}
	});
});

test("detects harnesses from config directories and PATH binaries", () => {
	withTempFixture(({ root, home, out }) => {
		mkdirSync(join(home, ".gemini", "config"), { recursive: true });
		mkdirSync(join(home, ".codex"), { recursive: true });
		mkdirSync(join(home, ".config", "opencode"), { recursive: true });
		mkdirSync(join(home, ".omp"), { recursive: true });
		mkdirSync(join(home, ".pi", "agent"), { recursive: true });
		mkdirSync(join(home, ".cursor"), { recursive: true });
		mkdirSync(join(home, ".claude"), { recursive: true });
		writeFileSync(join(home, ".gemini", "settings.json"), "{}\n");

		const binDir = join(root, "bin");
		writeShim(binDir, "claude", "#!/bin/sh\nexit 0\n");

		const res = runSetup(["--dry-run", "--out", out], {
			home,
			extraPath: binDir,
		});
		assert.equal(res.status, 0, res.stderr);
		for (const label of [
			"Claude Code: install native Claude Code plugins",
			"Google Antigravity:",
			"Codex:",
			"OpenCode:",
			"omp:",
			"pi:",
			"Cursor:",
			"Gemini CLI:",
		]) {
			assert.ok(res.stdout.includes(label), `expected ${label} in:\n${res.stdout}`);
		}
		assert.equal(existsSync(out), false, "--dry-run must not create outDir");
	});
});

test("non-TTY refuses without --yes and writes nothing", () => {
	withTempFixture(({ home, out }) => {
		const res = runSetup(
			["--client", "codex", "--plugins", "writing", "--out", out],
			{ home },
		);
		assert.notEqual(res.status, 0);
		assert.match(res.stderr, /Pass --yes/);
		assert.equal(existsSync(out), false);
	});
});

test("flat setup links selected plugins into all harness directories", () => {
	withTempFixture(({ home, out }) => {
		const res = runSetup(
			[
				"--client",
				"antigravity,codex,omp,pi,opencode",
				"--plugins",
				"gh,writing",
				"--out",
				out,
				"--yes",
			],
			{ home },
		);
		assert.equal(res.status, 0, res.stderr);

		const state = JSON.parse(readFileSync(join(out, "setup-state.json"), "utf8"));
		assert.deepEqual(state.flatClients, [
			"antigravity",
			"codex",
			"omp",
			"opencode",
			"pi",
		]);

		const targetDirs = [
			join(home, ".gemini", "config", "skills"),
			join(home, ".codex", "skills"),
			join(home, ".agents", "skills"),
			join(home, ".pi", "agent", "skills"),
			join(home, ".config", "opencode", "skills"),
		];
		for (const dir of targetDirs) {
			const entries = readdirSync(dir);
			assert.ok(
				entries.includes("writing-humanizer"),
				`missing writing-humanizer in ${dir}`,
			);
			assert.ok(
				entries.includes("writing-x-posts"),
				`missing writing-x-posts in ${dir}`,
			);
			assert.ok(
				entries.includes("writing-blog"),
				`missing writing-blog in ${dir}`,
			);
			assert.ok(entries.includes("gh-review"), `missing gh-review in ${dir}`);
			assert.equal(
				lstatSync(join(dir, "writing-humanizer")).isSymbolicLink(),
				true,
			);
		}
	});
});

test("claude native plugin mode installs via CLI and uninstalls tracked plugins", () => {
	withTempFixture(({ root, home, out }) => {
		const binDir = join(root, "bin");
		const logFile = join(root, "claude-calls.log");
		writeShim(
			binDir,
			"claude",
			`#!/bin/sh\necho "$*" >> "${logFile}"\nexit 0\n`,
		);

		const install = runSetup(
			["--client", "claude", "--plugins", "gh,writing", "--out", out, "--yes"],
			{ home, extraPath: binDir },
		);
		assert.equal(install.status, 0, install.stderr);

		const installCalls = readFileSync(logFile, "utf8").trim().split("\n");
		assert.deepEqual(installCalls, [
			"plugin marketplace add yocontra/skills",
			"plugin install gh@skills",
			"plugin install writing@skills",
		]);

		const state = JSON.parse(readFileSync(join(out, "setup-state.json"), "utf8"));
		assert.deepEqual(state.claudePlugins, ["gh", "writing"]);

		const uninstall = runSetup(["--uninstall", "--out", out, "--yes"], {
			home,
			extraPath: binDir,
		});
		assert.equal(uninstall.status, 0, uninstall.stderr);

		const allCalls = readFileSync(logFile, "utf8").trim().split("\n");
		assert.deepEqual(allCalls.slice(3), [
			"plugin uninstall gh@skills",
			"plugin uninstall writing@skills",
		]);
		assert.equal(existsSync(out), false);
	});
});

test("flat-claude links ~/.claude/skills/writing-humanizer and --uninstall removes it", () => {
	withTempFixture(({ home, out }) => {
		const install = runSetup(
			[
				"--client",
				"claude",
				"--flat-claude",
				"--plugins",
				"writing",
				"--out",
				out,
				"--yes",
			],
			{ home },
		);
		assert.equal(install.status, 0, install.stderr);

		const skillLink = join(home, ".claude", "skills", "writing-humanizer");
		assert.equal(lstatSync(skillLink).isSymbolicLink(), true);

		const uninstall = runSetup(["--uninstall", "--out", out, "--yes"], {
			home,
		});
		assert.equal(uninstall.status, 0, uninstall.stderr);
		assert.equal(existsSync(skillLink), false);
		assert.equal(existsSync(out), false);
	});
});

test("package.json bin target points to executable setup.mjs", () => {
	const pkg = JSON.parse(readFileSync(PACKAGE_JSON, "utf8"));
	assert.equal(pkg.bin.skills, "./scripts/setup.mjs");
	const binPath = resolve(REPO_ROOT, pkg.bin.skills);
	accessSync(binPath, constants.X_OK);
});

test("project mode flattens .claude/settings.json @skills plugins into .agents/skills and uninstalls", () => {
	withTempFixture(({ root, home }) => {
		const proj = join(root, "repo");
		mkdirSync(join(proj, ".claude"), { recursive: true });
		writeFileSync(
			join(proj, ".claude", "settings.json"),
			JSON.stringify({ enabledPlugins: { "security@skills": true } }, null, 2),
		);

		const dry = runSetup(["project", proj, "--dry-run"], { home });
		assert.equal(dry.status, 0, dry.stderr);
		assert.match(dry.stdout, /security/);
		assert.equal(existsSync(join(proj, ".agents")), false);

		const apply = runSetup(["project", proj, "--yes"], { home });
		assert.equal(apply.status, 0, apply.stderr);
		const skillLink = join(proj, ".agents", "skills", "security");
		assert.equal(lstatSync(skillLink).isSymbolicLink(), true);
		assert.equal(existsSync(join(skillLink, "SKILL.md")), true);

		const uninstall = runSetup(["--project", proj, "--uninstall", "--yes"], { home });
		assert.equal(uninstall.status, 0, uninstall.stderr);
		assert.equal(existsSync(skillLink), false);
		assert.equal(existsSync(join(proj, ".agents", ".skills-cache")), false);
	});
});
