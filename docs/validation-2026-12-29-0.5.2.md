# 0.5.2 发布验证记录（2026-12-29）

插件版本 `0.5.2`。最低支持版与推荐版保持未打补丁的 DSH `0.2.1-alpha.2`；本版本在未打补丁的 DSH `0.4.0-rc.1`（上游标签源码与官方桌面运行时）上完成正式候选验证，扩展 DSH peer 上界到 `<=0.4.0-rc.1`，不提高最低要求、不修改宿主、不使用版本豁免。发布提交由不可变标签 `v0.5.2` 固定；精确合并提交 SHA 与三平台 CI 运行链接记录在 [Release `v0.5.2`](https://github.com/Chaos-Paradox/dsh-search-proxy/releases/tag/v0.5.2)。基线工作树起点为 `0a41c0f8275a0daa66d279dd17e19f7f958db5d1`。

本记录不沿用 `0.5.1` 或更早构建的旧结论。`0.5.1` 只合入过 `main`，从未打标签或发布 GitHub Release；为避免已安装源码版 `0.5.1` 的客户端误判已最新，本批改动连同 DSH `0.4.0-rc.1` 兼容修复以 `0.5.2` 发布。

## 版本、哈希与工具链

- 包版本：`0.5.2`；`src/client/update-check.ts` 的 `CURRENT_VERSION` 与 `src/provider.ts` 的 `USER_AGENT` 同步为 `0.5.2`。
- tarball 文件：`dsh-search-proxy-0.5.2.tgz`。
- tarball SHA-256：`0de7ab604b034c35ab93809ff5d79ed7ba920e2e582baf5692f49b7c584cf487`（独立目录连续两次 `pnpm pack` 结果逐字节一致）。
- 包内文件数：35；`node scripts/audit-release.mjs` 隐私审计通过。
- Release 同时附带字节完全相同的固定名称资产 `dsh-search-proxy.tgz`（同一 SHA-256）与 `SHA256SUMS`，供市场条目 `.../releases/latest/download/dsh-search-proxy.tgz` 使用。
- 系统：macOS `27.2.1`（build `26B131`），arm64。
- 插件类型检查、单测、构建与打包：Node `v24.14.1`（插件 CI 同为 Node 24 列车），pnpm `11.7.0`（与 CI 一致）。
- 宿主源码构建、组合测试、宿主 CLI 安装与 Web 服务：官方 nodejs.org Node `v24.22.3`（满足 `0.4.0-rc.1` 的 `engines.node: ^24.22.3 || >=26.13.1`），宿主自带 pnpm `11.28.5`（两个宿主 `packageManager` 均为 `pnpm@11.28.5`）。浏览器：Playwright `playwright-core` 驱动已安装 `chromium-1228` 的 Google Chrome for Testing（macOS arm64）。

## 宿主精确身份与状态

1. 最低／推荐基准：未打补丁 DSH `0.2.1-alpha.2`
   - 标签 `dsh-v0.2.1-alpha.2`，提交 `d743267388641bc76f17c45ce8b4c231aed1d32c`。
   - 一次性源码 checkout，构建后 `git status --short` 为空，`pnpm install --frozen-lockfile` 与 `pnpm run build` 通过。
2. 候选源码：未打补丁 DSH `0.4.0-rc.1` 标签源码
   - 标签 `dsh-v0.4.0-rc.1`，提交 `a27af8b2726eccfcbdbffc1c79b5100248bb81bc`。
   - 一次性源码 checkout；首次在 `/tmp/...` 软链接路径下构建时 `tsrs` 两个聚合类型检查因 `/tmp` 与 `/private/tmp` 双路径模块身份失败（Host bundle 等其他 gate 已通过）；改用物理路径 `cd -P /private/tmp/dsh-host-0.4.0-rc.1` 后执行原版 `pnpm run build`，**12 个 gate 全部通过、0 失败、0 跳过**，`git status --short` 为空。宿主源码与补丁均未修改。
3. 候选运行时：官方桌面应用随附 DSH `0.4.0-rc.1` 运行时
   - 桌面应用 `version: 0.4.0-rc.1`，`dshBuildCommit: ffc697bec91f2534da31a64de8202ae0f2deae60`（应用内部构建提交标识，非公开 GitHub commit 查询结果），`dshBuildDirty: false`。
   - 从 `app.asar/dsh` 与 `app.asar.unpacked/dsh` 提取到非 ASAR 一次性目录，22,453 个文件与归档内容（含 unpacked 优先项）逐文件 SHA-256 比对 0 处不符；提取后按磁盘 `process.noAsar=true` 的真实模式恢复了 14 个 unpacked 辅助文件的可执行位。用户真实桌面应用目录未做任何修改（原文件权限实测 `0755` 正常）。
   - 运行时包版本：`@deepseek-ai/dsh-*` 为 `0.4.0-rc.1`，`@deepseek-ai/cordis` `4.3.0`，`@deepseek-ai/schemastery` `3.21.0`。审计还核对目标相关 24 个包的 `src`（329 个文件）与标签 `a27af8b` 一致。

## 本次执行的命令与结果

| 检查 | 命令与环境 | 结果 |
|---|---|---|
| 基准类型检查 | `pnpm run typecheck`（开发依赖固定 `0.2.1-alpha.2` / Cordis `~4.0.5-alpha.1`） | 通过 |
| 单元／客户端测试 | `pnpm test`（Vitest） | 27 个文件、258 项通过，0 失败、0 跳过（新增 `ctx[Symbol.for('cordis.root')]` 根解析、客户端槽位选择与 `this` 绑定、7 个新传输码开关、0.4 官方 API 新配置字段用例） |
| 候选纯 0.4 类型检查 | 独立目录把 `src/` 的 `@deepseek-ai/*`（含 cordis 4.3.0、schemastery 3.21.0、全部客户端包）仅链接到 `0.4.0-rc.1` 标签源码构建产物，`tsc --noEmit`（strict） | 通过（exit 0） |
| 构建 | `pnpm run build`（`tsdown && tsc -p tsconfig.client.json`） | 通过，`lib/` 重建并纳入提交；仅上游客户端包缺失 source map 的已知 Vite 警告 |
| 基准真实组合 | `DSH_SOURCE_ROOT=<alpha2 物理路径> npm_config_offline=true node tests/host-composition.mjs`（Node `24.22.3`） | 19/19 通过，0 跳过 |
| 候选源码真实组合 | `DSH_SOURCE_ROOT=<0.4 标签物理路径> DSH_EXPECTED_VERSION=0.4.0-rc.1 node tests/host-composition.mjs` | 19/19 通过，0 跳过 |
| 候选桌面运行时真实组合 | `DSH_RUNTIME_ROOT=<提取的 0.4 dsh 目录> DSH_EXPECTED_VERSION=0.4.0-rc.1 node tests/host-composition.mjs` | 19/19 通过，0 跳过 |
| 打包与隐私审计 | `pnpm pack --pack-destination ...`；`node scripts/audit-release.mjs <tarball>` | 通过，35 条目；两次打包 SHA-256 相同 |
| 托管生命周期＋真实上游搜索 | `pnpm run test:managed`（默认开启真实搜索，全新 `mkdtemp` 缓存，`finally` 清理） | 通过：首次准备审批等待 → 空缓存准备 uv/SearXNG/Python/依赖 → HTTP 就绪 → 真实搜索返回 3 条来源 → 停止端口不可达 → 缓存重启 → 重挂载复用缓存 → 同固定端口立即重启 → 清理回到待准备 → 清理后未审批不下载 → 插件卸载清理 |
| 两套全新 profile tarball 安装 | 各自全新 `DSH_HOME`，官方原版 CLI `plugin --profile web add <tarball 绝对路径>` | 均成功；`dsh.profile.bundles` 含 `dsh-search-proxy`；无 `compatibility.json` 豁免文件；`skippedBundles=[]`；`evaluatePluginCompatibility` 为 `undefined` |
| 包内文件逐字节核对 | 解包 tarball 与两套 profile 已安装 `node_modules/dsh-search-proxy` 比对 SHA-256 | 两套均为 35/35 文件逐字节一致 |
| peer 解析核对 | 两个 profile 内 `pnpm peers check` | 仅有 5 个宿主提供包（cordis、 dsh-credentials、dsh-launch-environment、dsh-typert-protocol、dsh-web）未装在 profile 根目录的 `missing peer` 提示（DSH `autoInstallPeers: false` 的正常机制，运行时由宿主安装锚点解析）；0 个版本不匹配的 `unmet peer` |
| 默认配置核对 | 官方 CLI `--profile web --dump-config` 与 RPC `searxngRuntime/status` | 路由 `searchProvider: searxng`、`fetchProvider: searxng-http`；`authEnabled: false`，`allowOfficialFallback`／`allowOfficialApiFallback`／`allowOfficialFetchFallback` 全部 false；`routeRestore.capability: available` |

### 真实浏览器 Web 设置卡验收（无额外 `--patch` 的标准 Web profile）

两个 Web 服务均使用各自宿主的官方原版 CLI 以 `web --no-open --port 0 --host 127.0.0.1`（全新 `DSH_HOME`、无额外 patch 文件）启动，Chromium 以 `zh-CN` locale 打开带 `?token=` 的登录 URL，通过真实 DOM 按钮、输入框和下拉框操作：

| 步骤 | 基准 `0.2.1-alpha.2` | 候选 `0.4.0-rc.1` |
|---|---|---|
| 卡片挂载位置与版本 | `plugins.item` 入口，显示 `v0.5.2`；页面仅 1 个卡片实例 | bundle 详情页（侧栏「已安装 → dsh-search-proxy」）内嵌 `plugins.bundle.config`（key `dsh-search-proxy`），显示 `v0.5.2`；未出现在「内置」组，页面仅 1 个实例 |
| 初始状态与默认许可 | `phase: needs-setup`；路由面板为 `searxng` / `searxng-http`，付费备用路由显示关闭；2 个可见复选框均未勾选 | 同样默认路由与付费关闭；默认 2 个可见复选框未勾选 |
| 首次准备（点击卡片「准备并启动」） | 27.1 秒到 `ready`，系统分配自动端口 `50631`；HTTP `GET /config` 200 且含 `engines` 数组 | 39.1 秒到 `ready`；HTTP `GET /config` 200 |
| 保存语言与端口重启 | 下拉框选 `en`、填固定端口 `50667` 后点「保存」；重启到 `ready` 且地址为对应端口，profile `cordis.patch.yml` 含新设置且付费开关未开启 | 同样保存 `en` 与固定端口 `51132` 并重启到 `ready`，持久化正确 |
| 卡片「测试搜索」 | `outcome: success`，HTTP 200，**20 条来源**，`language: en`，`officialFallbackUsed: false`，`authUsed: false`；卡片显示成功文案与来源 | 首次全流程测试返回 HTTP 200 / 0 来源（`outcome: empty`，卡片正确提示「请求已完成，但没有返回可用来源」，未调用官方备用）。随后直接查实例原生 `/search` 返回 20 条结果且 `unresponsive_engines` 含 `brave` 限流、`duckduckgo` CAPTCHA、`wikipedia` 限流，确认为上游引擎瞬时波动；稍后再次点击卡片「测试搜索」一次即返回 `success`、HTTP 200、**20 条来源**、`language: en`、`officialFallbackUsed: false`、`authUsed: false`（界面报告可用来源数 20、实例鉴权／官方备用均为「否」） |
| 停止与重启（卡片按钮） | 点「停止」到 `stopped` 且端口不可达；点「启动 / 重试 / 重启」后 `ready` 且仍用同一端口 | 同样停止端口不可达、重启回到同一端口且可用 |
| 浏览器错误 | `pageerror` 0，console `error` 0 | 修复后最终运行 `pageerror` 0，console `error` 0 |
| 后端退出清理 | SIGTERM 后端（退出码 0）后，托管 SearXNG 监听子进程（PID 78202）退出，SearXNG 端口与 Web 端口均不可达，`ps` 无残留 | 同样托管子进程（PID 78385）退出，两个端口不可达，无残留进程 |
| CLI 卸载 | 后端停止后官方 CLI `plugin --profile web remove dsh-search-proxy`：依赖与 bundle 选择移除，`cordis.patch.yml` 用户配置逐字节保留 | 与基准相同 |

提取的非 ASAR 桌面运行时在首次启动早期曾有一条 `cua-macos` 原生助手 `EACCES` 警告，原因已查明为提取脚本最初按 ASAR 头模式写文件漏了可执行位；随后已按真实磁盘权限修正（实测原应用内为 `0755`）。CUA 与本次搜索/设置卡无关，未使用任何宿主补丁或版本豁免。

## 兼容矩阵与实现变更说明

- `peerDependencies` 的 6 个 `@deepseek-ai/dsh-*` 包统一为 `>=0.2.1-alpha.2 <=0.4.0-rc.1`；DSH 检查器（`includePrerelease: true`）对 `0.2.1-alpha.2` 与 `0.4.0-rc.1` 均放行，并拒绝尚未验证的 `0.4.0-rc.2` 和 `0.4.0`。`@deepseek-ai/cordis` peer 改为 `>=4.0.5-alpha.1 <5.0.0`（0.4 为 4.3.0，类型与运行仅使用兼容接口）。
- 未添加 `engines.dsh`：`0.2.1-alpha.2` 的 `evaluatePluginCompatibility` 不读取 `engines.dsh`，保持省略可让两代宿主检查同一份 peer 列表。
- `tests/host-composition.mjs` 的 `targets` 保留 `0.2.1-alpha.2`、`0.2.1-rc.2`、`0.4.0-rc.1` 三项，逐项显式声明 `explicitSearch`（三者均为 `false`，0.4.0-rc.1 无 `web.searchWithProvider`）、`overlayPaths`（仅 `0.4.0-rc.1` 为 `true`，`0.2.2-rc.3` 起生效）、`homeOverrideEditable`（仅 `0.4.0-rc.1` 为 `true`）与 `modernApis`。`0.2.1-rc.2` 矩阵条目保留但本次未重跑（其 `modernApis: true` 与原 `DSH_RUNTIME_ROOT` 调用分支一致），不声称本次重测了它。
- DSH `0.4.0-rc.1` 的公开 `configEditor` 会把 home 覆盖编辑写回 home 补丁：路由恢复若与 bundle 继承值一致则移除 home 冗余覆盖并返回 `restored`；启动命令行 overlay 仍返回 `blocked` 且不改 profile/home 文件。`routeRestore` 文案与中英文 `official-fallback` 文档已同步说明。

## 未覆盖、未验证项与边界

- 未调用真实付费 DeepSeek API，未用真实账号登录测试 OAuth/账号 token 授权路径（官方直连备用仅用本地 fixture 与 API key 引用验证，默认全部关闭）。`deepseekAccount.resolveToken` 在目标运行时仍存在但源码标记为 `private`；本次未接入内部 `deepseekAuth` 私有参数细节，真实账号路径未验证。
- 未驱动 Electron 桌面原生窗口 UI；Web 验收使用官方桌面运行时的原版 `dsh web` CLI 在 Chromium 中完成。CUA、桌面原生文件选择器等无关组件不在本次验证范围。
- 卡片设置页的外部实例鉴权表单输入、`disable/enable` 按钮切换未在浏览器逐步重走；对应真实凭据存储、请求头隔离、凭据不回显、开关持久化、整包启停/移除路由恢复已由两套宿主的 19/19 组合测试覆盖。
- 未验证 Node `22.19`（CI 与本机均 Node 24；`0.4.0-rc.1` 自身要求 Node `>=24.22.3`），未验证 Linux/Windows 本地 Web 卡片全流程与矩阵外架构；三系统 CI 仅执行现有 `test.yml`（typecheck、Vitest、build、pack/audit、`SEARXNG_SMOKE_SEARCH=0` 托管冒烟），CI 链接以本次发布提交对应的实际运行结果为准。
- 不声称 `>=0.2.1-alpha.2 <=0.4.0-rc.1` 范围内每个版本或 `0.4.0` 正式版均已验证；`0.4.0-rc.2` 及更高版本明确不在声明范围内。
- 发布到 npm 注册表未执行（本机未登录 npm，且 `dsh-search-proxy` 此前未在 npm 发布）；仍按既有方式分发 GitHub Release 预构建 tarball。
