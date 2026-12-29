# DSH Search & Proxy

**English** | [中文](README.zh.md)

Add **web search without a search API key by default** to [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness), or connect DSH to a proxy you already use.

- **Want free search?** Search through SearXNG, without installing Docker or Python yourself.
- **Prefer official search?** Keep it and use the optional proxy to help with connectivity and downloads.

The minimum and recommended host is DSH `0.2.1-alpha.2`. Version `0.5.2` is also verified on unpatched DSH `0.4.0-rc.1` (upstream tag and official Desktop runtime). The maintainer also reported using `0.2.1-rc.3`. [Compatibility and test coverage](docs/host-compatibility.md)

## Install and start

> Upgrading from `dsh-web-search-searxng`? Follow the [migration guide](docs/rename.md) first so your saved settings keep working.

**1. Install the plugin.** Open **Plugins → Add plugin** in DSH, paste this address, then enable the plugin. No Git required.

```text
https://github.com/Chaos-Paradox/dsh-search-proxy/releases/download/v0.5.2/dsh-search-proxy-0.5.2.tgz
```

Or install from the terminal (also works for updating an existing installation to `0.5.2` without a version exemption):

```sh
dsh plugin --profile web add -w "https://github.com/Chaos-Paradox/dsh-search-proxy/releases/download/v0.5.2/dsh-search-proxy-0.5.2.tgz"
```

**2. Start local search.** Open **Plugins → DSH Search & Proxy**. On a fresh setup, **Automatic** chooses local hosting when no instance address is configured. Click **Prepare and start** the first time. When **Search service** shows **Ready**, click **Test search**. A cached runtime starts with the DSH backend.

First use downloads the runtime. The default port is `0`, so the OS chooses an available port and the card shows the actual address. [CLI installation and more options](docs/reference.md#install-options)

### Connect or share a service

| Goal | Card settings |
|---|---|
| Let DSH run SearXNG | Choose **Managed local service**, keep local port `0`, save, and prepare the service. |
| Connect an existing SearXNG | Choose **Existing instance** and enter the base URL reachable from the DSH backend, such as `http://127.0.0.1:8088` or `https://search.example.com/searxng`. Enable JSON on the instance. Save, then click **Test search**. |
| Share with apps on the same machine | Set an available fixed local port such as `18080`. Save, wait until the service is ready, and enter its **Active endpoint** in the other app. |
| Connect from another device | Set up an SSH local port forward to the DSH backend and use the forwarded address. See [the SSH steps](docs/managed-runtime.md#connect-from-another-device). |

The card in this release has port shortcuts under **Connection** and a **Copy address** button under **Search service**. [Older v0.5.0 settings screenshot](docs/settings-0.5.0.en.jpg)

### Reference setup

The maintainer uses a managed local service, automatic port selection, the instance's default language, and a selection of 14 web, news, research and reference engines. In the updated card, choose **Search preferences → Engines → Maintainer’s selection**, adjust the selection if needed, and save. The [reference YAML](docs/configuration.md#maintainer-reference-configuration) contains the full example. Engine availability depends on your instance and network.

<details>
<summary>Preview the updated connection and search settings</summary>

![Local port shortcuts and the maintainer's engine selection in the updated card](docs/settings-connection.en.png)

</details>

## Just want the proxy?

Leave the plugin enabled and keep official search selected in DSH. **You do not need to prepare local SearXNG.** At the bottom of the plugin page, enter your existing proxy's host and HTTP / Mixed port, read the risk notice, and confirm to enable it.

The proxy is off by default. It may improve connectivity and download speed, depending on your network and proxy, and may affect other DSH network requests. [See the proxy panel](docs/proxy-0.5.0.en.jpg) · [Setup and risks](docs/proxy-risk.md).

## Costs and further reading

The SearXNG path has no per-search API fee. Model calls and official services retain their own pricing; the plugin's paid fallback is off by default.

- [Engines, languages, existing instances and authentication](docs/configuration.md)
- [Service lifecycle and sharing with apps and other devices](docs/managed-runtime.md)
- [Official fallback, routing and fees](docs/official-fallback.md)
- [Detailed reference: architecture, troubleshooting and development](docs/reference.md)
- [Comparison with official search](docs/quality-benchmark.md)
- [Release notes](https://github.com/Chaos-Paradox/dsh-search-proxy/releases)

[MIT License](LICENSE)
