# Host compatibility and release testing policy

English | [中文](host-compatibility.zh.md)

This policy applies to future plugin updates. Preserve supported host behavior and investigate newer releases on demand. `AGENTS.md` and the pull request template reference this policy.

## Version roles

| Role | Current target | Change rule |
|---|---|---|
| Minimum supported | Unpatched DSH `0.2.1-alpha.2` | Keep regression coverage. Raising the minimum requires an explicit compatibility break and migration notes; do not silently raise it in a patch release. |
| Recommended | Also `0.2.1-alpha.2` | Promote a newer version only after real-host, packed-artifact and Web-card validation. |
| Verified candidate target | DSH `0.4.0-rc.1` (`0.5.2` validated on unpatched tag source `a27af8b2726eccfcbdbffc1c79b5100248bb81bc` and official Desktop runtime); not promoted to recommended | Minimum and recommended stay `0.2.1-alpha.2`. Candidate evidence and compatibility boundaries are recorded below and in [validation-2026-12-29-0.5.2.md](validation-2026-12-29-0.5.2.md). |
| Newer-version feedback | DSH `0.2.1-rc.3`, reported working by the maintainer on 2026-10-26; not promoted to recommended | See the feedback and evidence scope below. A formal matrix expansion still requires the exact build and validation record. |
| Upstream development branch | Outside the support promise | Optional observation, pinned to the tested commit. Failures identify future changes, not permission to loosen peers or block a passing baseline release. |

Run one target when minimum and recommended are identical. Keep both after they diverge. Record failed candidates and decide whether to repair or defer support; do not describe known failures as compatible.

The fixed baseline is [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), tag [`dsh-v0.2.1-alpha.2`](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.1-alpha.2), commit `d743267388641bc76f17c45ce8b4c231aed1d32c`. Use standard base/Web bundles, without host patches or compatibility exemptions.

Current DSH `@deepseek-ai/dsh-*` peers declare `>=0.2.1-alpha.2`, and `@deepseek-ai/cordis` peer declares `>=4.0.5-alpha.1 <5.0.0`; development dependencies stay on the `0.2.1-alpha.2` train (and Cordis `~4.0.5-alpha.1`) to protect the baseline build. `engines.dsh` is intentionally omitted so both host generations check the same peer list. These ranges are installation declarations, not proof that every version in the range was tested. Consult `package.json` and evidence for the actual build.

### When to investigate newer hosts

Starting with 0.5.4, run regression tests on the minimum host and handle later hosts on a best-effort basis. Upstream releases require no version sweep. Collect the exact build, plugin version, platform, install method and redacted error on reports. Reproduce as needed in a disposable profile. Distinguish admission, loading and behavior. Use the full candidate procedure below for promotion.

Both the baseline and 0.4.0-rc.1 match DSH peers with `includePrerelease: true` in `packages/boot/app-boot/src/plugin-compatibility.ts`. The latter prioritizes `engines.dsh` when present. Both checks reject 0.2.1-alpha.1 and admit 0.2.1-alpha.2, 0.4.0-rc.2 and 0.4.0. Package manager prerelease rules, other dependencies and runtime APIs can still affect installation or loading. Older archives retain their declarations. See [0.5.3 evidence](validation-2026-12-29-0.5.3.md).

### Verified target: DSH 0.4.0-rc.1 (plugin 0.5.2)

`0.5.2` widens peer declarations to include `0.4.0-rc.1` after real-host validation and adapts to verified public API changes without raising the minimum or using version exemptions:

- `ctx[Symbol.for('cordis.root')]` replaces `ctx.root` (`0.2.2-rc.2`, Cordis change); `rootContextOf` falls back to legacy `.root` on `0.2.1-alpha.2`.
- Test contexts use `ProfileContext.overlayPaths` (`0.2.2-rc.3`) where declared and `overlays` on older hosts. On DSH `0.4.0-rc.1`, the public `configEditor` writes home overrides back to the home patch (and removes redundant home route overrides matching bundle config); launch overlays still block writes. `0.2.1-alpha.2` and `0.2.1-rc.2` reject home/overlay writes. Confirmation UI copy documents both outcomes.
- Client card registers in `plugins.bundle.config` (`key: dsh-search-proxy`) on hosts declaring that keyed slot (DSH `0.4.0-rc.1`, bundle detail page) and falls back to `plugins.item` (`id: web-search-searxng`) on older hosts.
- Explicitly enabled fetch fallback accepts the seven classified transport codes added in `0.2.2-rc.1` (`WEB_FETCH_DNS_FAILED` through `WEB_FETCH_NETWORK_ERROR`) alongside `WEB_FETCH_TIMEOUT` and `WEB_PROVIDER_ERROR`; URL, redirect, content-type and size policy refusals never trigger a paid retry.
- Direct official API fallback reads both newer per-operation fields (`searchBaseURL`/`searchApiKeyEnv`, `fetchBaseURL`/`fetchApiKeyEnv`) and legacy `baseURL`/`apiKeyEnv`. `web.searchWithProvider` remains absent on `0.4.0-rc.1`, so legacy `allowOfficialFallback` still fails closed without an official request; paid API switches remain off by default.

### DSH 0.2.1-rc.3 feedback (2026-10-26)

The maintainer confirmed that the current plugin works in DSH `0.2.1-rc.3`. The conversation did not include the exact host build commit, OS/architecture, command logs or itemized coverage, so this is maintainer testing feedback, not a claim that this documentation update reran the full host composition and release acceptance checks.

Consider promoting `rc.3` after adding a reproducible validation record under this policy. This report does not establish coverage for other versions or every platform.

## Required checks

Code, dependency, build, bundle and installation changes must pass existing CI. Changes to Web interfaces, settings, client injection/RPC, credentials, subprocesses, cleanup, configuration precedence, routing or fallback also require real-host composition regression before merging. Every release requires the full release checks below, even without expanding the host range.

Documentation-only changes need consistent links, versions, commands and support statements, not repeated runtime downloads or upstream searches.

| Layer | Coverage | Execution and current tools |
|---|---|---|
| Plugin regression | Types, provider, cancellation/redirects, authentication, card/controller and build | Run `typecheck`, `test`, `build`. Existing CI covers Linux, macOS and Windows on Node 24. |
| Real-host composition | Bundles, actual configuration layers/settings/credentials, routing, enable/disable/removal and result limits | Run `test:host` for minimum/recommended hosts before merging interface changes and before every release. |
| Managed lifecycle | Empty-cache setup, HTTP readiness, cached restart, stop/disposal | Existing three-OS CI runs `test:managed` with `SEARXNG_SMOKE_SEARCH=0`. It uses development dependencies' public subprocess provider, so it does not replace full host validation. |
| Release package and Web card | Actual tarball installation, standard Web-profile boot, rendering, save/search/service actions | Validate clean profiles on minimum/recommended hosts for every release. Record the full Web flow on at least one OS and state other platform coverage. |
| Real upstream search | Actual self-hosted/external search sources | Complete at least one connected validation before release with `test:e2e` or default `test:managed`. Diagnose engine outages/rate limits separately from host compatibility. |

Node support starts at `22.19`, while current CI runs Node 24 only. Add a Linux + Node `22.19.0` type/unit/build job as a follow-up, retaining Node 24 for three-OS managed lifecycle checks. Do not claim that additional CI combination passed before it exists.

## Reproducible local commands

Prepare a clean, fixed and built host. First-time macOS/Linux shell example; Windows uses equivalent paths and environment syntax:

```sh
git clone --depth 1 --branch dsh-v0.2.1-alpha.2 https://github.com/deepseek-ai/deepseek-harness.git /tmp/dsh-host-0.2.1-alpha.2
git -C /tmp/dsh-host-0.2.1-alpha.2 rev-parse HEAD
git -C /tmp/dsh-host-0.2.1-alpha.2 status --short
pnpm --dir /tmp/dsh-host-0.2.1-alpha.2 install --frozen-lockfile
pnpm --dir /tmp/dsh-host-0.2.1-alpha.2 run build
```

Check the baseline commit and use the host's declared `packageManager`. Reuse a matching built checkout when available. In this plugin directory, use its pnpm requirements:

```sh
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm test
pnpm run build
DSH_SOURCE_ROOT=/tmp/dsh-host-0.2.1-alpha.2 pnpm run test:host
SEARXNG_SMOKE_SEARCH=0 pnpm run test:managed
pnpm run release:pack
```

Use a suitable deployment for real upstream search:

```sh
pnpm run test:managed
SEARXNG_BASE_URL=http://127.0.0.1:8080 pnpm run test:e2e
```

The external instance must already run with JSON enabled; the second command does not start it. Real searches require network access. A CI lifecycle pass with `SEARXNG_SMOKE_SEARCH=0` is not a real-search pass.

## Packed-artifact and Web acceptance

Install the actual generated tarball by absolute path in disposable standard Web profiles on each target host. Record the commands and tarball checksum. Do not reuse a development symlink or a user's real profile. Resolve plugin peers normally through the target host, without borrowing baseline dependencies from the development checkout.

1. Install, enable and boot: no missing interface/injection errors; SearXNG is the default route, while higher-priority user configuration remains effective.
2. Managed mode: ready card and automatic port; engine/language saves affect the next search; port changes restart; stopping/exiting closes the owned endpoint.
3. External mode: keyless search works; a protected local test endpoint rejects missing/wrong credentials and accepts the correct custom header. Secrets stay outside ordinary configuration/read responses. Endpoint/path/header changes do not reuse another target's credential; managed mode and official fallback do not receive instance credentials.
4. Disable, re-enable and remove: routes resolve from remaining layers, settings are retained as designed, and no owned service remains.
5. Failure/cancellation: actionable errors and no default paid request. Test optional fallback against the target's public capabilities; report missing capabilities instead of patching private host implementation.

## Adding a host version

1. Read upstream release notes for `ctx.web`, settings, credentials, subprocesses, client injection, RPC and bundle changes. Record an exact version/tag/commit.
2. Install the same plugin tarball into an isolated candidate host/profile. Do not alter the baseline or user configuration. Add separate type/build validation using candidate dependencies when needed; do not mix release trains to bypass peer failures.
3. Extend composition tests into a version matrix. `tests/host-composition.mjs` defaults to exact baseline `0.2.1-alpha.2` and audits only explicit entries in its `targets` table, selected by `DSH_EXPECTED_VERSION`. Use `DSH_SOURCE_ROOT` for a built source checkout or `DSH_RUNTIME_ROOT` (plain filesystem `dsh` directory with `node_modules`, not inside `app.asar`) for a packaged runtime. The `targets` table records per-version capability expectations (`explicitSearch`, `overlayPaths`, `homeOverrideEditable`, `modernApis`) while preserving baseline cases. On macOS, run host source `pnpm run build` from its physical path (`cd -P`), because `/tmp` symlink paths split `tsrs` module identity. Deleting assertions, skipping failures or relabeling versions is not a repair.
4. Validate baseline and candidate composition, release installation, Web card and affected lifecycle behavior. New optional capabilities need both candidate success and old-host capability-absence coverage.
5. After passing, update version roles here, README/configuration notes and documented test coverage, with a new validation record. Otherwise document unsupported or limited behavior.

## Reuse by change scope

- Check links and wording for evidence-only edits. PR and main CI skip changes confined to validation records, AGENTS.md and the PR template. Packaged docs and READMEs still run CI. Branch pushes rely on PRs or manual dispatch. A new PR revision cancels obsolete runs. Check required-status rules before enabling path filters.
- All three systems run types, units, build and managed lifecycle. Linux also checks the lib diff. Add composition for host changes as above. Reuse passing checks for the same commit. Start host and Web acceptance with the Linux artifact `release-<SHA>-<attempt>` while other systems run. Require all three before release.
- Use one audited Linux archive or run `pnpm run release:pack` locally after building. Supply a fresh destination to avoid overwriting a package. Match SHA-256 against the log and reuse the same bytes for installation and distribution. For evidence-only commits verify `git diff --exit-code "$BUILD_SHA" HEAD -- . ':(exclude)docs/validation-*.md'` and record both commits. Revalidate changed packages.
- Set ALPHA to the absolute built host directory, PKG to the verified absolute archive path and ENDPOINT to the temporary card URL for the search instance. On macOS/Linux the helper audits the archive, creates an isolated DSH_HOME, compares installed files, starts Web twice, removes the plugin and compares patches. Complete the manual card checklist above, stop each Web session with Ctrl-C and check port release. Reuse the running loopback instance for real E2E. If default results are empty, record the failure and engine state and try one available engine once. Keep the source assertion and leave acceptance pending if empty. Clean up temporary homes after review. Keep tokenized Web URLs private.

```sh
sh scripts/check-web.sh "$ALPHA/apps/cli/lib/bin.js" "$PKG"
# In another terminal during the first Web session:
SEARXNG_BASE_URL="$ENDPOINT" pnpm run test:e2e

# Only after empty default results and when Bing is available
SEARXNG_BASE_URL="$ENDPOINT" SEARXNG_E2E_ENGINES=bing pnpm run test:e2e
```

## Release evidence

Create `docs/validation-YYYY-MM-DD-<plugin-version>.md` for each release:

```text
Plugin version/commit; tarball path and SHA-256:
Exact host version/tag/commit; unpatched status:
OS/architecture, Node and pnpm:
Types/unit/build: commands, results, logs or CI links
Real composition: commands and results
Tarball installation/Web card: profile, steps, results
Managed lifecycle and real search: separate results
Official fallback capability and behavior:
Skipped, failed and uncovered checks with reasons:
```

Evidence belongs to a specific plugin build and host combination. Historical records do not automatically certify a new release. Untested architectures, distributions, older hosts or new candidates must remain explicitly unverified.
