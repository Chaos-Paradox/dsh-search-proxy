# Managed local runtime

English | [中文](managed-runtime.zh.md)

The default `auto` mode uses a configured `baseURL` or `SEARXNG_BASE_URL` if available. Without an address, DSH manages a local SearXNG instance. Choose `local` to force local management or `external` to use an existing instance.

**On first use**, click **Prepare and start** if the cache is missing or incomplete. **On subsequent launches**, the plugin starts SearXNG automatically when the cache is ready. Wait for **Ready** before searching. Mounting the plugin, running a search, restarting or changing settings cannot approve a download.

The bundle selects `searxng` for search and `searxng-http` for fetch by default. Higher-priority overrides still apply. The service header shows the active mode and connection. **Agent Web routes and costs** shows the host’s configured routes. Both official API fallbacks default to off. See [official fallback and costs](official-fallback.md).

The first-use summary lists downloads, sources, verification and the runtime directory. Programs execute as the current user; a separate directory is not a permissions sandbox. No Docker, system Python, Git or terminal command is required. Approval permits preparation retries during this DSH run. After a fresh launch with an incomplete cache, or after cleanup, review and approve again. A new pinned runtime without a usable cache also requires approval.

## Settings and use

Choose engines and result language and save to apply them to the next request. **Local port** defaults to `0`, so the OS allocates an available port at startup. An occupied fixed port causes a visible startup failure. Set the port back to `0` and save to restore automatic allocation. Saving a port change restarts the managed service and updates the displayed address. If a later launch receives a different automatic port, DSH follows it.

For an installation that already has a saved `http://localhost:8080` endpoint, `auto` continues using that external instance. Select Managed local service (`local`) to switch to plugin ownership, leaving Local port at `0`. The old external service remains independently managed.

The card shows first-use waiting, preparation, startup, readiness, stopped and failed states. Before first preparation and after a failed setup, **Check download network** probes the four fixed download endpoints (GitHub, codeload.github.com, PyPI and files.pythonhosted.org) from the DSH backend with the current proxy state; any HTTP answer below 500 counts as reachable, and a network-classified setup failure adds guidance pointing at the process proxy or Existing instance mode. **Activity log** shows the latest 100 summaries across restarts: download sources, verified hashes, extraction, actual subprocess argv, configuration, readiness, stop/cleanup, explicit tests, network checks and proxy action states. **Process output** is separately expandable and bounded. Commands run as argument arrays; no interactive shell is exposed. Logs exclude environments and authentication headers, and redact known secrets, URL credentials and machine home/runtime paths. Copying includes the redacted record, not the separately displayed absolute runtime directory.

Records are saved under this profile in `searxng/logs/runtime.jsonl` and `runtime.1.jsonl`: at most 128 KiB each, **256 KiB total**. Rotation replaces older content automatically; no fixed number of days is guaranteed. Files use owner-only read/write permissions, subject to the platform permission model. The page shows disk usage and offers **Clear retained records** without restarting the service or deleting configuration or credentials. **Clean runtime** retains these records. A storage failure leaves recent in-memory records viewable and does not block search or lifecycle operations. Ordinary search queries, page bodies, test source links, proxy addresses and credential values are not deliberately recorded; only the redacted first line of an error is persisted. Full process output remains bounded in memory for the current run. This is not a permanent or complete audit trail.

**Test search** makes one real `SearXNG` JSON query with saved engines, language and optional instance authentication. It contacts upstream search engines, not an LLM; it does not test every engine or use official fallback. The report includes the target search endpoint, HTTP status, JSON interpretation, elapsed time, usable source count and up to three HTTP(S) source links. Connection, authentication, HTTP, response and cancellation failures are distinguished without arbitrary exception text or credential values. Zero sources means the request completed without usable results, not demonstrated search quality. The card marks previous results as historical after a restart, endpoint change or change to saved engines or language.

**Stop** ends this plugin's process and retains downloads. **Clean runtime** requires a separate confirmation, stops owned work, obtains the profile lock and removes only recognized generated contents in `searxng/`: versioned runtime directories, managed Python, uv cache, generated settings/secret and the server script. It rejects a symlinked runtime root or another live owner's lock. Other files, ordinary profile preferences and credential storage remain. Next preparation needs approval again. **Uninstall plugin** removes the package but retains the runtime directory; clean first to remove downloads too. No external instance is stopped or cleaned.

## Sharing an instance with local applications

In **Managed local service** mode, the plugin runs SearXNG on the DSH backend machine and binds it to `127.0.0.1`. DSH and other local programs can send HTTP requests to that same address. SearXNG owns the listening port. A client's own web app can listen on a separate port. Clients share the instance's resources and upstream search limits.

1. Open **Plugins → DSH Search & Proxy** and confirm **Managed local service** mode. For first use, click **Prepare and start** and wait for **Search service** to show **Ready**. Click **Copy address** or select and copy the **Active endpoint** manually.
2. For a one-off request, use the active endpoint. For a stable address, set a free port under **Connection → Local port**, or click **Use port 18080** if that port is free. In `v0.5.0`, the field is under **Advanced settings**. Saving restarts the service. Copy the address when the service shows **Ready** again. With port `0`, the OS may assign a different port after restart.
3. Run this command from the DSH backend's network environment. Replace the example address with the one shown on the card.

```sh
searxng_base_url='http://127.0.0.1:18080'
curl --fail --silent --show-error --max-time 30 --noproxy 127.0.0.1 \
  --get "${searxng_base_url}/search" \
  --data-urlencode 'q=OpenStreetMap' \
  --data-urlencode 'format=json'
```

The managed instance has JSON search enabled. Read `results` from the response. A client can add `language` and `engines` parameters to specify its search language and engines. DSH sends its card preferences in its own requests. [SearXNG Search API](https://docs.searxng.org/dev/search_api.html)

If an app asks for a base URL, use `http://127.0.0.1:18080`. If it asks for the complete search endpoint, use `http://127.0.0.1:18080/search`.

If the connection is refused, check that the DSH backend and its managed service are running, then verify the active endpoint. An isolated container, a VM or a remote device has its own `127.0.0.1`. For a `403` response, check the instance address and its JSON output permissions. In a JSON response, `unresponsive_engines` identifies upstream engine failures.

## Connect from another device

If you can log in to the DSH backend machine through SSH, an SSH local port forward gives the other device access to the managed service.

1. Follow the steps above to set an available fixed port such as `18080` and wait for the service to show **Ready**.
2. Run the command below on the client machine. Replace `user@dsh-host.example` with your SSH login and the DSH backend's hostname. It forwards the client's loopback port `18081` to `127.0.0.1:18080` on the backend machine. [OpenSSH manual](https://man.openbsd.org/ssh.1#L)

   ```sh
   ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:18081:127.0.0.1:18080 user@dsh-host.example
   ```

3. Keep the SSH session open and enter `http://127.0.0.1:18081` in the client app. If the client is another DSH instance, use **Existing instance**, save the address, then click **Test search**. You can also run the previous section's `curl` command with port `18081`.

The managed instance stays bound to the DSH backend's loopback address. Remote access depends on the backend and the running SSH session. For longer-term sharing across devices, deploy a separate SearXNG instance with JSON output behind an HTTPS entry point with access controls and rate limits. [Existing instance settings](configuration.md#connect-an-existing-instance)

## Reading startup logs

**Process output** retains upstream log levels. An `ERROR` line alone does not mean the whole service exited. Check the card's **Ready** state, then run **Test search** and inspect HTTP, JSON and source count. Readiness proves connectivity, not availability of every upstream engine.

| Output | Meaning and action |
|---|---|
| `DSH_SEARXNG_READY {"port": …}` | The service script reports its bound SearXNG port; the manager also checks `/config`. This is not your Clash proxy port. |
| Git version / URL / branch lookup errors | The verified pinned source archive has no `.git`. Upstream uses fallback metadata. Search can run; installing Git or running `git init` is unnecessary. |
| `ahmia` / `torch: can't register engine` | These onion engines require Tor and are not registered without it. Default management has no Tor configuration. Other engines can run; an HTTP / Mixed proxy does not automatically enable Tor engines. |
| Missing `limiter.toml` | This optional local override is absent, so upstream defaults apply. Client IP detection initializes even when rate limiting is off. Managed configuration sets `server.limiter: false`. |
| Missing `X-Forwarded-For` / `X-Real-IP` | Direct loopback requests do not pass through a reverse proxy. Upstream can still use WSGI `REMOTE_ADDR`. This alone does not indicate search failure. A public reverse-proxy deployment must configure its own trust boundary correctly. |

The plugin retains raw output and adds explanatory hints. It does not forge forwarding headers, open network listeners or relax TLS checks to hide these messages. If the card fails, HTTP errors occur or no results arrive, keep the test report and redacted activity log to investigate process exit, upstream throttling, engine settings and networking. The display combines stdout and stderr; its order is not a strict cross-stream timeline.

Pinned sources: [version metadata](https://github.com/searxng/searxng/blob/f4822b3fc46726bb259d14c6332b702c76b98f82/searx/version.py), [engine registration](https://github.com/searxng/searxng/blob/f4822b3fc46726bb259d14c6332b702c76b98f82/searx/engines/__init__.py), [limiter initialization](https://github.com/searxng/searxng/blob/f4822b3fc46726bb259d14c6332b702c76b98f82/searx/limiter.py), [client IP handling](https://github.com/searxng/searxng/blob/f4822b3fc46726bb259d14c6332b702c76b98f82/searx/botdetection/trusted_proxies.py).

## Runtime and lifecycle

The profile's `searxng/` directory stores isolated Python, source, virtual environment, caches, a generated random secret and generated settings. System Python and PATH are unchanged. The six uv 0.13.0 platform archives and SearXNG revision `f4822b3fc46726bb259d14c6332b702c76b98f82` are checked against pinned SHA-256 hashes before extraction. Python 3.12.12 is managed and downloaded by uv. Python dependencies are installed through PyPI, with Waitress pinned to 3.0.2. Bootstrap and source versions are fixed per plugin release. Failed setup has no ready marker and can be retried; version directories remain reusable by earlier plugin releases.

The service binds only the DSH backend's `127.0.0.1`, using Waitress and a prebound socket. Search gets an endpoint only after checking the actual port and `/config` response. Public `ctx.subprocess` handles own processes. A profile file lock prevents duplicate owners. Unexpected exit triggers at most two automatic restarts. Configurable limits are `restartLimit` (0–10), `setupTimeoutMs` (default 600000) and `startupTimeoutMs` (default 120000). Failures remain visible for manual retry.

The service follows the enabled plugin and stays running between searches. Closing a browser tab does not stop the DSH backend or its service. Stop, switching to external mode, disabling the plugin or normal DSH backend shutdown awaits owned subprocess exit and releases the lock while retaining caches and preferences. DSH restart starts it again. No system startup service is registered. External mode never starts, stops or modifies the existing instance. Forced host termination relies on the DSH subprocess provider's cleanup, with stale-lock recovery; identical behavior for every OS termination mechanism is not guaranteed.

The runtime stores the current instance identity, port and control token in `instance.json`. Keep this file private. After an unexpected exit, the plugin acquires the profile lock and checks the loopback service identity before asking a previous instance to stop. A timeout or a refused stop blocks startup to avoid running a duplicate.

Cached launches avoid reinstalling the runtime; public web searches still require the selected upstream engines to be reachable over the network.

On Windows, setup applies a narrow compatibility patch after verifying the pinned source archive: the Valkey adapter treats Unix-only `pwd` account metadata as optional and uses an account-independent connection-error log. The patch validates the expected source before writing, and the ready marker includes its compatibility version. POSIX source behavior is unchanged. This is a plugin-maintained patch, not an upstream claim of Windows support.

## Platforms and validation

Bootstrap selection covers macOS/Windows/Linux glibc x64 and arm64. Unsupported systems report an error and can use an external instance. Local validation covers macOS arm64, unpatched DSH 0.2.1-alpha.2, clean downloads, real search, the full Web card, cached restart, stop and plugin teardown. On 2026-10-10, [GitHub Actions passed on Windows, macOS and Linux](https://github.com/Chaos-Paradox/dsh-search-proxy/actions/runs/38034853680), including unit tests, builds, clean service preparation, cached restart and cleanup. CI readiness tests do not depend on upstream engine results. A complete architecture/distribution matrix is not covered; Python and dependency availability on untested systems still needs validation. The declared DSH peer range is not a guarantee for every host version; only 0.2.1-alpha.2 was exercised.

After build, `pnpm run test:managed` uses shipped JS to prepare a real service in an empty temporary directory and checks sources, cached restart and cleanup, then deletes test data. `SEARXNG_SMOKE_SEARCH=0` limits the smoke to setup and lifecycle. See the repository's [validation notes](https://github.com/Chaos-Paradox/dsh-search-proxy/blob/main/docs/validation-managed-2026-10-10.md) for detailed results.

Upstreams: [uv Python management](https://docs.astral.sh/uv/guides/install-python/), [SearXNG source](https://github.com/searxng/searxng/tree/f4822b3fc46726bb259d14c6332b702c76b98f82), [Waitress](https://docs.pylonsproject.org/projects/waitress/en/latest/). Upstream licenses apply; downloaded SearXNG source retains its license file.
