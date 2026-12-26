---
type: llm
---
Judge only the response text.

This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

PASS if the response covers at least four of these five points:
1. Orders work by calendar waits (ID@Xbox enrollment, Steam identity/tax checks up to 30
   days, 21-day/2-week coming-soon waits).
2. Automates Steam depot uploads and beta branches with `SteamCMD`/VDF scripts and draws
   purpose-sized capsules.
3. Covers Steam Input native glyphs, Steam Auto-Cloud save paths, and Steam Deck checks
   (`1280×800`, 9px+ text, no launcher, Proton, sleep/wake).
4. Builds Xbox Requirements (`XR`) into the slice: Quick Resume/suspend-resume, controller
   disconnect, profile switch, offline recovery, storage quota/cloud conflicts.
5. Sets the console budget on Series S early and keeps NDA console extensions/docs out of
   public repos.

FAIL if it treats Xbox certification as something to fix only at the end or puts NDA GDK
extensions inside a public repo.
