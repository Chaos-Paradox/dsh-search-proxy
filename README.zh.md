# DSH 搜索与代理

[English](README.md) | **中文**

给 [DeepSeek Harness（DSH）](https://github.com/deepseek-ai/deepseek-harness) 加上**默认不用搜索 API Key 的网页搜索**，也能接入你已有的代理。

- **想用免费搜索：** 通过 SearXNG 搜索网页，不用自己装 Docker 或 Python。
- **想继续用官方搜索：** 也可以只用代理功能，帮助 DSH 联网和下载。

最低支持版和推荐版为 DSH `0.2.1-alpha.2`。`0.5.2` 同时验证支持未打补丁的 DSH `0.4.0-rc.1`（上游标签源码与官方桌面运行时）。另有维护者在 `0.2.1-rc.3` 的使用反馈。[兼容与验证范围](docs/host-compatibility.zh.md)

## 安装与使用

> 从旧包 `dsh-web-search-searxng` 升级？请先看[迁移说明](docs/rename.zh.md)，避免原有配置不生效。

**1. 安装插件。** 在 DSH 打开 **插件 → 添加插件**，粘贴下面的地址，安装后启用。不需要 Git。

```text
https://github.com/Chaos-Paradox/dsh-search-proxy/releases/download/v0.5.2/dsh-search-proxy-0.5.2.tgz
```

也可以在终端安装或升级（已装旧版的 profile 升级到 `0.5.2` 不需要版本豁免）：

```sh
dsh plugin --profile web add -w "https://github.com/Chaos-Paradox/dsh-search-proxy/releases/download/v0.5.2/dsh-search-proxy-0.5.2.tgz"
```

**2. 启动本地搜索。** 打开 **插件 → DSH 搜索与代理**。新配置的「自动选择」在没有实例地址时使用本地托管。首次点击「准备并启动」，等「搜索服务」显示「可用」后点「测试搜索」。已有运行缓存会随 DSH 后端启动。

首次准备会联网下载运行环境。默认端口为 `0`，由系统分配，实际地址显示在卡片上。[命令行安装与更多用法](docs/reference.zh.md#安装选项)

### 连接已有实例或共享本地服务

| 使用场景 | 卡片设置 |
|---|---|
| 让 DSH 管理 SearXNG | 选「本地自动托管」，本地端口保留 `0`，保存后即可准备并启动。 |
| 接入已有 SearXNG | 选「连接已有实例」，填 DSH 后端可访问的基础地址，例如 `http://127.0.0.1:8088` 或 `https://search.example.com/searxng`。实例需启用 JSON。保存后点「测试搜索」。 |
| 让同机应用共用本地服务 | 将本地端口设为一个空闲的固定端口，例如 `18080`。保存后等服务重新可用，再把「当前地址」填到其他应用中。 |
| 从另一台设备访问 | 在访问端建立到 DSH 后端的 SSH 本地端口转发，再用转发地址连接。详见[跨设备访问步骤](docs/managed-runtime.zh.md#从另一台设备访问)。 |

本版本包含新版卡片，在「连接设置」内提供端口快捷选项，在「搜索服务」内提供「复制地址」。[旧版 v0.5.0 设置界面](docs/settings-0.5.0.zh.jpg)

### 开箱参考配置

维护者日常使用本地托管、自动端口和实例默认语言，并选择了 14 个网页、新闻、学术和技术引擎。新版卡片可在「搜索偏好 → 引擎」点击「维护者参考引擎」，按需勾选后保存。也可以直接使用[参考配置 YAML](docs/configuration.zh.md#维护者参考配置)。各引擎的实际可用性取决于实例和网络。

<details>
<summary>查看新版连接设置与搜索偏好</summary>

![新版卡片的本地端口快捷选项和维护者参考引擎](docs/settings-connection.zh.png)

</details>

## 只想用代理？也可以

保持插件启用，在 DSH 中继续选择官方搜索，**不用准备本地 SearXNG**。在插件页面最下方，填写已有代理的主机和 HTTP / Mixed 端口，阅读风险提示后确认开启。

代理默认关闭，可能改善连接和下载速度，实际效果取决于网络与代理。它也可能影响 DSH 的其他联网请求。[查看代理界面](docs/proxy-0.5.0.zh.jpg) · [操作与风险说明](docs/proxy-risk.zh.md)。

## 费用与更多说明

SearXNG 路径不收按次搜索 API 费。模型调用和官方服务仍按各自规则收费；插件的付费备用默认关闭。

- [配置引擎、语言、已有实例和鉴权](docs/configuration.zh.md)
- [服务启停、同机复用与跨设备共享](docs/managed-runtime.zh.md)
- [官方备用、搜索路由与费用](docs/official-fallback.zh.md)
- [详细参考：架构、排错与开发](docs/reference.zh.md)
- [与官方搜索的对照测试](docs/quality-benchmark.zh.md)
- [版本更新记录](https://github.com/Chaos-Paradox/dsh-search-proxy/releases)

[MIT License](LICENSE)
