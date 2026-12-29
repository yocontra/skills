# Format-specific checklists and REA provider caveats

Pass the matching section to hunters as extra context. REA tool names are short: `open_binary` means `mcp__rea__open_binary`. When REA or a format provider is unavailable, apply the same checks to output from [fallback-toolchain.md](fallback-toolchain.md).

## REA provider caveats

- **Android (`JADX`)**: needs a caller-supplied JADX MCP JAR (`REA_JADX_MCP_JAR`) and JDK 17+; REA setup does not install either.
- **WebAssembly (`WABT`)**: needs caller-supplied WABT 1.0.42 (`REA_WABT_BIN_DIRECTORY`).
- **.NET (`inspect_managed_*`)**: REA managed inspection returns metadata and IL inventory only, not C# source. For full method bodies use `ilspycmd` from [fallback-toolchain.md](fallback-toolchain.md), then hand off to [source-audit.md](../source-audit.md).
- **Firmware (`inspect_firmware_regions`, `extract_firmware`)**: Binwalk 3.1 and Unblob 26.6 run on Linux only and report `provider_missing` elsewhere; extract via fallback into `$RE_DIR`, then open extracted ELF binaries with REA `open_binary`.

## Format checklists

### Electron and JavaScript
REA: `inspect_electron_fuses`, `analyze_javascript_application` (`detail: "summary"`, `source_paths` for `package.json`, main, preload), `inspect_analysis_view`, `trace_application_feature` (`channel` or `api` seed).
- `nodeIntegration: true` or `contextIsolation: false` in `BrowserWindow` (XSS becomes RCE or reaches preload globals).
- `contextBridge.exposeInMainWorld` surface and unvalidated `ipcMain.handle` / `ipcMain.on` sender/argument checks.
- `shell.openExternal()` command/protocol injection, `webSecurity: false`, `allowRunningInsecureContent`, custom `protocol.handle` traversal/SSRF.
- Fuses (`RunAsNode`, `EnableNodeCliInspectArguments`, disabled ASAR integrity); hardcoded secrets; lossy `.jsc` `bytenode` bytecode.

### Android
REA: `inspect_android_package` (summary + `manifest`), `search_android_classes`, `inspect_android_class`, `inspect_android_method`, `trace_android_references`, `decode_android_resources`, `project_android_application_graph`.
- Exported activities, services, receivers, and content providers without permissions; `android:debuggable`; `android:allowBackup`.
- `res/xml/network_security_config.xml` cleartext traffic or user trust anchors; SQLi in provider `query()`; traversal in `openFile()`.
- WebView `setJavaScriptEnabled(true)` + `addJavascriptInterface`, file URL access, `loadUrl` with intent data.
- Native `lib/*.so` via native route; hardcoded secrets; `google-services.json` / Firebase URLs.

### iOS and macOS apps
REA: `open_binary` on `.ipa`/`.app`, `inspect_artifact`, `project_apple_application_graph`, `inspect_plist`, `inspect_signature`, `inspect_macho`, `trace_dylib_resolution`, `get_objc_classes`, `analyze_swift_types`, `inspect_native_dispatch_metadata`.
- Keychain accessibility looser than `kSecAttrAccessibleWhenUnlockedThisDeviceOnly`; sensitive data on general pasteboard.
- Custom URL schemes / universal links injection; ATS `NSAllowsArbitraryLoads`; `WKWebView` JS bridges / `evaluateJavaScript`.
- Excessive entitlements (`get-task-allow`, disabled library validation, missing hardened runtime); hijackable `@rpath` dylibs; XPC listener client validation.
- FairPlay-encrypted App Store `.ipa` binaries cannot be decompiled here; audit readable plists/entitlements/resources/frameworks.

### .NET
REA: `inspect_managed_artifact`, `inspect_managed_members`, `inspect_managed_native_boundaries`, `verify_managed_native_boundaries`.
- `BinaryFormatter`, `NetDataContractSerializer`, `LosFormatter`, Json.NET `TypeNameHandling != None` deserialization RCE.
- `Process.Start` with external input, string-concatenated SQL, P/Invoke with caller-controlled lengths, hardcoded keys/connection strings.
- NativeAOT binaries have no IL; route as native code.

### WebAssembly
REA: `inspect_wasm_artifact` (`detail: "summary"`), then `exports`, `imports`, `wat` facets via `inspect_analysis_view`.
- Exported JS-reachable functions, unchecked linear-memory copies, host-imported functions, hardcoded keys in data segments, client-side crypto.

### Firmware, kernel modules, and drivers
REA: `inspect_firmware_regions` / `extract_firmware` (Linux) + `open_binary` + `inspect_binary_layout`; kernel `.ko`/`.sys`/kext via `open_binary`, `search_procedures` (`module_init`, `DriverEntry`, `ioctl`, `IOUserClient`), `inspect_native_api`, `analyze_function`.
- Firmware: `httpd`/`lighttpd`/CGI/`upnpd`/`telnetd` header/query/form buffer overflows, `system`/`popen`/`exec*` command injection, hardcoded creds, missing NX/PIE/canary/RELRO, shared keys/certs, extracted root filesystem scripts via [source-audit.md](../source-audit.md).
- Kernel: `.ko` `ioctl` `copy_from_user`/`copy_to_user` sizes and missing locks; `.sys` `IRP_MJ_DEVICE_CONTROL` `METHOD_NEITHER` unchecked buffers and weak ACLs; macOS `IOUserClient` entitlement and size checks.
