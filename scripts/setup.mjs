#!/usr/bin/env node
/**
 * Cross-harness installer for @yocontra/skills.
 * Supports Claude Code native plugins and flat skill linking for other harnesses.
 */

import { spawnSync } from "node:child_process";
import {
	accessSync,
	constants,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MARKETPLACE_SLUG = "yocontra/skills";
const MARKETPLACE_NAME = "skills";
const FLATTEN_SCRIPT = join(REPO_ROOT, "scripts", "flatten-skills.py");
const MARKETPLACE_JSON = join(REPO_ROOT, ".claude-plugin", "marketplace.json");

function defaultOutDir() {
	const dataHome =
		process.env.XDG_DATA_HOME || join(homedir(), ".local", "share");
	return join(dataHome, "agent-skills");
}

function tilde(targetPath) {
	const home = homedir();
	return targetPath.startsWith(home)
		? `~${targetPath.slice(home.length)}`
		: targetPath;
}

function which(cmd) {
	const pathEnv = process.env.PATH || "";
	const exts =
		process.platform === "win32"
			? (process.env.PATHEXT || ".EXE;.CMD;.BAT").split(";")
			: [""];
	for (const dir of pathEnv.split(process.platform === "win32" ? ";" : ":")) {
		if (!dir) continue;
		for (const ext of exts) {
			const candidate = join(dir, cmd + ext);
			try {
				accessSync(candidate, constants.X_OK);
				return candidate;
			} catch {
				// Not executable in this PATH entry.
			}
		}
	}
	return null;
}

function parseCsvFlag(values) {
	if (!values) return [];
	return values
		.flatMap((value) => value.split(","))
		.map((part) => part.trim())
		.filter(Boolean);
}

function loadMarketplacePlugins() {
	const data = JSON.parse(readFileSync(MARKETPLACE_JSON, "utf8"));
	return Array.isArray(data.plugins) ? data.plugins : [];
}

function buildRegistry() {
	const home = homedir();
	const env = process.env;
	const claudeConfigDir = env.CLAUDE_CONFIG_DIR || join(home, ".claude");
	const codexHome = env.CODEX_HOME || join(home, ".codex");
	const configHome = env.XDG_CONFIG_HOME || join(home, ".config");
	const opencodeDir = join(configHome, "opencode");
	const piAgentDir = env.PI_CODING_AGENT_DIR || join(home, ".pi", "agent");

	return [
		{
			id: "claude",
			aliases: [],
			label: "Claude Code",
			skillsDir: join(claudeConfigDir, "skills"),
			detect: () => Boolean(which("claude") || existsSync(claudeConfigDir)),
			supportsPlugin: () => Boolean(which("claude")),
		},
		{
			id: "antigravity",
			aliases: ["agy"],
			label: "Google Antigravity",
			skillsDir: join(home, ".gemini", "config", "skills"),
			detect: () =>
				Boolean(
					which("agy") ||
						existsSync(join(home, ".gemini", "antigravity-cli")) ||
						existsSync(join(home, ".gemini", "config")),
				),
		},
		{
			id: "codex",
			aliases: [],
			label: "Codex",
			skillsDir: join(codexHome, "skills"),
			detect: () => Boolean(which("codex") || existsSync(codexHome)),
		},
		{
			id: "opencode",
			aliases: [],
			label: "OpenCode",
			skillsDir: join(opencodeDir, "skills"),
			detect: () => Boolean(which("opencode") || existsSync(opencodeDir)),
		},
		{
			id: "omp",
			aliases: [],
			label: "omp",
			skillsDir: join(home, ".agents", "skills"),
			detect: () => Boolean(which("omp") || existsSync(join(home, ".omp"))),
		},
		{
			id: "pi",
			aliases: [],
			label: "pi",
			skillsDir: join(piAgentDir, "skills"),
			detect: () =>
				Boolean(
					which("pi") ||
						existsSync(join(home, ".pi")) ||
						existsSync(piAgentDir),
				),
		},
		{
			id: "cursor",
			aliases: [],
			label: "Cursor",
			skillsDir: join(home, ".cursor", "skills"),
			detect: () =>
				Boolean(
					which("cursor") ||
						which("cursor-agent") ||
						existsSync(join(home, ".cursor")),
				),
		},
		{
			id: "gemini",
			aliases: [],
			label: "Gemini CLI",
			skillsDir: join(home, ".gemini", "skills"),
			detect: () =>
				Boolean(
					which("gemini") || existsSync(join(home, ".gemini", "settings.json")),
				),
		},
		{
			id: "agents",
			aliases: [],
			label: "Agent Skills",
			skillsDir: join(home, ".agents", "skills"),
			detect: (alreadyDetectedIds) =>
				!alreadyDetectedIds.has("omp") &&
				existsSync(join(home, ".agents", "skills")),
		},
	];
}

const USAGE = `Usage:
  skills [setup] [options]
  skills project [dir] [options]
  skills list
  skills help

Install plugins natively in Claude Code and link flattened skills into every
detected Agent Skills harness (Antigravity, Codex, OpenCode, omp, pi, Cursor,
Gemini CLI), or install a project's .claude/settings.json @skills plugins into
its .agents/skills/ folder for cross-harness use.

Options:
  -y, --yes            Apply changes without prompting
      --all-detected   Target all detected harnesses (default without --client)
      --client <name>  Select specific harness(es), comma-separated or repeated:
                       claude, antigravity (agy), codex, opencode, omp, pi,
                       cursor, gemini, agents
      --project <dir>  Install .claude/settings.json @skills plugins into <dir>/.agents/skills
      --plugins <name> Install only these plugins, comma-separated or repeated
      --flat-claude    Link flat skills to ~/.claude/skills instead of native plugins
      --out <path>     Flattened output folder (default: ~/.local/share/agent-skills)
      --dry-run        Print the planned changes without modifying files
      --uninstall      Remove installed symlinks, flattened files, and tracked plugins
  -h, --help           Show this help message`;

function runChecked(cmd, args, label) {
	const result = spawnSync(cmd, args, { encoding: "utf8" });
	if (result.error) {
		throw new Error(`${label} failed: ${result.error.message}`);
	}
	if (result.status !== 0) {
		const detail = (result.stderr || result.stdout || "").trim();
		throw new Error(
			`${label} exited with code ${result.status}${detail ? `: ${detail}` : ""}`,
		);
	}
	return result;
}

function readSetupState(statePath) {
	if (!existsSync(statePath)) return {};
	try {
		return JSON.parse(readFileSync(statePath, "utf8"));
	} catch {
		return {};
	}
}

function writeSetupState(statePath, state) {
	mkdirSync(dirname(statePath), { recursive: true });
	writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`);
}

function syncClaudeMarketplace() {
	const add = spawnSync(
		"claude",
		["plugin", "marketplace", "add", MARKETPLACE_SLUG],
		{ encoding: "utf8" },
	);
	if (add.error) {
		throw new Error(`claude plugin marketplace add failed: ${add.error.message}`);
	}
	if (add.status === 0) return;
	const combined = `${add.stdout || ""}\n${add.stderr || ""}`;
	if (/already|exists|installed/i.test(combined)) {
		runChecked(
			"claude",
			["plugin", "marketplace", "update", MARKETPLACE_NAME],
			"claude plugin marketplace update",
		);
		return;
	}
	throw new Error(
		`claude plugin marketplace add exited with code ${add.status}: ${combined.trim()}`,
	);
}

async function confirmApply(yes) {
	if (yes) return true;
	if (!process.stdin.isTTY) {
		console.error("Pass --yes to apply without a terminal.");
		return false;
	}
	const rl = createInterface({ input: process.stdin, output: process.stdout });
	try {
		const answer = await rl.question("Apply these changes? [Y/n] ");
		const normalized = answer.trim().toLowerCase();
		return normalized === "" || normalized === "y" || normalized === "yes";
	} finally {
		rl.close();
	}
}

function resolveClients(registry, clientFlags) {
	if (clientFlags.length === 0) {
		const detected = [];
		const detectedIds = new Set();
		for (const harness of registry) {
			if (harness.detect(detectedIds)) {
				detected.push(harness);
				detectedIds.add(harness.id);
			}
		}
		return detected;
	}

	const byToken = new Map();
	for (const harness of registry) {
		byToken.set(harness.id, harness);
		for (const alias of harness.aliases) byToken.set(alias, harness);
	}

	const selected = [];
	const seenIds = new Set();
	const unknown = [];
	for (const token of clientFlags) {
		const harness = byToken.get(token.toLowerCase());
		if (!harness) {
			unknown.push(token);
			continue;
		}
		if (!seenIds.has(harness.id)) {
			seenIds.add(harness.id);
			selected.push(harness);
		}
	}
	if (unknown.length > 0) {
		const valid = registry
			.flatMap((h) => [h.id, ...h.aliases])
			.join(", ");
		console.error(
			`Unknown --client value(s): ${unknown.join(", ")}. Supported: ${valid}`,
		);
		process.exit(1);
	}
	return selected;
}

function formatPlan(planItems, outDir, selectedPlugins, totalPlugins) {
	const scopeNote = selectedPlugins
		? `${selectedPlugins.length} plugin(s): ${selectedPlugins.join(", ")}`
		: `all ${totalPlugins} plugins`;
	console.log(`Setup plan (${scopeNote}):`);
	const seenDirs = new Map();
	for (const item of planItems) {
		if (item.mode === "plugin") {
			console.log(
				`  - ${item.harness.label}: install native Claude Code plugins (${MARKETPLACE_SLUG})`,
			);
			continue;
		}
		const dirKey = resolve(item.harness.skillsDir);
		if (seenDirs.has(dirKey)) {
			seenDirs.get(dirKey).labels.push(item.harness.label);
		} else {
			seenDirs.set(dirKey, {
				labels: [item.harness.label],
				dir: item.harness.skillsDir,
			});
		}
	}
	for (const entry of seenDirs.values()) {
		console.log(
			`  - ${entry.labels.join(" / ")}: link flattened skills into ${tilde(entry.dir)}`,
		);
	}
	if (seenDirs.size > 0) {
		console.log(`  - flattened store: ${tilde(outDir)}`);
	}
}

async function runUninstall({ yes, dryRun, outDir, statePath }) {
	const manifestPath = join(outDir, "manifest.json");
	const hasManifest = existsSync(manifestPath);
	const state = readSetupState(statePath);
	const claudePlugins = Array.isArray(state.claudePlugins)
		? state.claudePlugins
		: [];

	if (!hasManifest && claudePlugins.length === 0) {
		console.log(`Nothing installed at ${tilde(outDir)}.`);
		return 0;
	}

	console.log("Uninstall plan:");
	if (hasManifest) {
		console.log(`  - remove flattened skills and symlinks tracked at ${tilde(outDir)}`);
	}
	if (claudePlugins.length > 0) {
		console.log(
			`  - uninstall ${claudePlugins.length} Claude Code plugin(s): ${claudePlugins.join(", ")}`,
		);
	}

	if (dryRun) return 0;
	if (!(await confirmApply(yes))) return 1;

	if (hasManifest) {
		const py = which("python3");
		if (!py) {
			console.error("python3 is required to remove flattened skill symlinks.");
			return 1;
		}
		const res = runChecked(
			py,
			[FLATTEN_SCRIPT, "--out", outDir, "--uninstall"],
			"flatten-skills --uninstall",
		);
		if (res.stdout.trim()) console.log(res.stdout.trim());
	}

	if (claudePlugins.length > 0 && which("claude")) {
		for (const name of claudePlugins) {
			runChecked(
				"claude",
				["plugin", "uninstall", `${name}@${MARKETPLACE_NAME}`],
				`claude plugin uninstall ${name}@${MARKETPLACE_NAME}`,
			);
		}
	}

	if (existsSync(statePath)) rmSync(statePath, { force: true });
	if (existsSync(outDir) && readdirSync(outDir).length === 0) {
		rmSync(outDir, { recursive: true, force: true });
	}
	console.log("Done.");
	return 0;
}

function readProjectEnabledSkills(projectDir, allPluginNames) {
	const settingsPath = join(projectDir, ".claude", "settings.json");
	if (!existsSync(settingsPath)) {
		throw new Error(`Missing ${settingsPath} (pass --plugins to select plugins explicitly).`);
	}
	const data = JSON.parse(readFileSync(settingsPath, "utf8"));
	const enabled = data.enabledPlugins || {};
	const names = Object.entries(enabled)
		.filter(([k, v]) => v === true && k.endsWith("@skills"))
		.map(([k]) => k.slice(0, -"@skills".length))
		.sort();
	const unknown = names.filter((n) => !allPluginNames.includes(n));
	if (unknown.length > 0) {
		throw new Error(`Unknown @skills plugin(s) in ${settingsPath}: ${unknown.join(", ")}`);
	}
	return names;
}

async function runProjectMode({
	projectDir,
	selectedPlugins,
	allPluginNames,
	dryRun,
	yes,
	uninstall,
}) {
	if (uninstall) {
		console.log(`Project uninstall plan (${projectDir}):`);
		console.log(`  - remove flattened @skills links and .agents/.skills-cache`);
		if (dryRun) return 0;
		if (!(await confirmApply(yes))) return 1;
		const py = which("python3");
		if (!py) {
			console.error("python3 is required to remove project skill links.");
			return 1;
		}
		const res = runChecked(
			py,
			[FLATTEN_SCRIPT, "--project", projectDir, "--uninstall"],
			"flatten-skills --project --uninstall",
		);
		if (res.stdout.trim()) console.log(res.stdout.trim());
		return 0;
	}

	const plugins = selectedPlugins || readProjectEnabledSkills(projectDir, allPluginNames);
	const scope = plugins.length > 0 ? `${plugins.length} plugin(s): ${plugins.join(", ")}` : "0 @skills plugins";
	console.log(`Project setup plan (${projectDir}, ${scope}):`);
	console.log(`  - link flattened skills into ${join(projectDir, ".agents", "skills")}`);
	if (dryRun) return 0;
	if (!(await confirmApply(yes))) return 1;

	const py = which("python3");
	if (!py) {
		console.error("python3 is required to flatten project skills.");
		return 1;
	}
	const args = [FLATTEN_SCRIPT, "--project", projectDir];
	if (selectedPlugins) args.push("--plugins", selectedPlugins.join(","));
	const res = runChecked(py, args, "flatten-skills --project");
	if (res.stdout.trim()) console.log(res.stdout.trim());
	return 0;
}

async function main() {
	let parsed;
	try {
		parsed = parseArgs({
			args: process.argv.slice(2),
			allowPositionals: true,
			options: {
				yes: { type: "boolean", short: "y" },
				"all-detected": { type: "boolean" },
				client: { type: "string", multiple: true },
				project: { type: "string" },
				plugins: { type: "string", multiple: true },
				"flat-claude": { type: "boolean" },
				out: { type: "string" },
				"dry-run": { type: "boolean" },
				uninstall: { type: "boolean" },
				help: { type: "boolean", short: "h" },
			},
		});
	} catch (err) {
		console.error(err.message);
		console.error("\nRun `skills --help` for usage.");
		process.exit(2);
	}

	const { values, positionals } = parsed;
	const subcommand = positionals[0] || (values.project ? "project" : "setup");

	if (values.help || subcommand === "help") {
		console.log(USAGE);
		return;
	}

	const marketplacePlugins = loadMarketplacePlugins();
	if (subcommand === "list") {
		for (const plugin of marketplacePlugins) {
			console.log(
				`${plugin.name.padEnd(22)} ${String(plugin.version).padEnd(8)} ${plugin.description}`,
			);
		}
		console.log(`\n${marketplacePlugins.length} plugins total.`);
		return;
	}

	if (subcommand !== "setup" && subcommand !== "project") {
		console.error(`Unknown command: ${subcommand}\n\n${USAGE}`);
		process.exit(2);
	}

	const allPluginNames = marketplacePlugins.map((p) => p.name);
	const pluginFlags = parseCsvFlag(values.plugins);
	const unknownPlugins = pluginFlags.filter((p) => !allPluginNames.includes(p));
	if (unknownPlugins.length > 0) {
		console.error(
			`Unknown --plugins name(s): ${unknownPlugins.join(", ")}. Run \`skills list\` to inspect available plugins.`,
		);
		process.exit(1);
	}
	const selectedPlugins =
		pluginFlags.length > 0 ? [...new Set(pluginFlags)] : null;

	if (subcommand === "project" || values.project) {
		const projectDir = resolve(values.project || positionals[1] || ".");
		process.exitCode = await runProjectMode({
			projectDir,
			selectedPlugins,
			allPluginNames,
			dryRun: Boolean(values["dry-run"]),
			yes: Boolean(values.yes),
			uninstall: Boolean(values.uninstall),
		});
		return;
	}

	const outDir = resolve(values.out || defaultOutDir());
	const statePath = join(outDir, "setup-state.json");

	if (values.uninstall) {
		process.exitCode = await runUninstall({
			yes: Boolean(values.yes),
			dryRun: Boolean(values["dry-run"]),
			outDir,
			statePath,
		});
		return;
	}

	const registry = buildRegistry();
	const clientFlags = parseCsvFlag(values.client);
	const targets = resolveClients(registry, clientFlags);

	if (targets.length === 0) {
		const valid = registry.map((h) => h.id).join(", ");
		console.log(
			`No supported harnesses detected. Re-run with --client <name> (${valid}).`,
		);
		return;
	}

	const planItems = targets.map((harness) => {
		const usePlugin =
			harness.id === "claude" &&
			!values["flat-claude"] &&
			harness.supportsPlugin?.();
		return { harness, mode: usePlugin ? "plugin" : "flat" };
	});

	formatPlan(planItems, outDir, selectedPlugins, allPluginNames.length);
	if (values["dry-run"]) return;

	if (!(await confirmApply(Boolean(values.yes)))) {
		process.exitCode = 1;
		return;
	}

	const flatItems = planItems.filter((item) => item.mode === "flat");
	if (flatItems.length > 0) {
		const py = which("python3");
		if (!py) {
			console.error(
				"python3 is required to flatten and link skills for non-plugin harnesses.",
			);
			process.exit(1);
		}
		const linkTargets = flatItems.map((item) => item.harness.id).join(",");
		const args = [FLATTEN_SCRIPT, "--out", outDir, "--link", linkTargets];
		if (selectedPlugins) args.push("--plugins", selectedPlugins.join(","));
		const res = runChecked(py, args, "flatten-skills");
		if (res.stdout.trim()) console.log(res.stdout.trim());
	}

	const pluginItem = planItems.find((item) => item.mode === "plugin");
	let installedClaudePlugins = [];
	if (pluginItem) {
		const toInstall = selectedPlugins || allPluginNames;
		syncClaudeMarketplace();
		for (const name of toInstall) {
			runChecked(
				"claude",
				["plugin", "install", `${name}@${MARKETPLACE_NAME}`],
				`claude plugin install ${name}@${MARKETPLACE_NAME}`,
			);
		}
		installedClaudePlugins = toInstall;
		console.log(
			`claude: installed ${toInstall.length} plugin(s) from ${MARKETPLACE_SLUG}`,
		);
	}

	const prev = readSetupState(statePath);
	const nextState = {
		...prev,
		updatedAt: new Date().toISOString(),
	};
	if (flatItems.length > 0) {
		const prevFlat = Array.isArray(prev.flatClients) ? prev.flatClients : [];
		nextState.flatClients = [
			...new Set([...prevFlat, ...flatItems.map((item) => item.harness.id)]),
		].sort();
	}
	if (installedClaudePlugins.length > 0) {
		const prevPlugins = Array.isArray(prev.claudePlugins)
			? prev.claudePlugins
			: [];
		nextState.claudePlugins = [
			...new Set([...prevPlugins, ...installedClaudePlugins]),
		].sort();
	}
	writeSetupState(statePath, nextState);

	console.log("Restart your agent sessions to load the updated skills.");
}

main().catch((err) => {
	console.error(err.message || err);
	process.exit(1);
});
