# 宿主兼容与发布测试约定

[English](host-compatibility.md) | 中文

本约定适用于后续插件更新。目标是保留已支持宿主的行为，按反馈复现更高版本问题。`AGENTS.md` 与 PR 模板引用本文件。

## 版本约定

| 角色 | 当前约定 | 更新方式 |
|---|---|---|
| 最低支持版 | 未打补丁的 DSH `0.2.1-alpha.2` | 后续更新持续回归；提高最低要求需明确记录兼容性破坏与升级路径，不在修补版中悄悄修改。 |
| 推荐版 | 当前同为 `0.2.1-alpha.2` | 新版通过真实宿主、发布包和设置页验证后，才更新推荐版。 |
| 已验证候选目标 | DSH `0.4.0-rc.1`（`0.5.2` 在未打补丁的标签源码 `a27af8b2726eccfcbdbffc1c79b5100248bb81bc` 与官方桌面运行时上验证；未晋升推荐版） | 最低版与推荐版保持 `0.2.1-alpha.2`；候选证据与兼容边界见下节及 [0.5.2 验证记录](validation-2026-12-29-0.5.2.md)。 |
| 新版使用反馈 | DSH `0.2.1-rc.3`，维护者于 2026-10-26 反馈实测通过（未晋升推荐版） | 具体反馈与证据范围见下节；扩大正式验证矩阵前仍需补齐精确构建和检查记录。 |
| 上游开发分支 | 不作为支持承诺 | 可选观察任务；每次固定实际提交。失败用于提前发现接口变化，不自动放宽依赖或阻断基准版发布。 |

最低版与推荐版相同只运行一次。推荐版以后发生变化时，两个版本都必须保留，不能只测最新版。候选测试失败后需记录原因并决定修复或暂不支持，不能把已知失败的候选写成兼容版本。

当前固定基准：

- 上游仓库：<https://github.com/deepseek-ai/deepseek-harness>
- 发布标签：[`dsh-v0.2.1-alpha.2`](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.1-alpha.2)
- 提交：`d743267388641bc76f17c45ce8b4c231aed1d32c`
- 使用标准 base/Web bundle，不打宿主补丁，不使用兼容性豁免。

当前 DSH `@deepseek-ai/dsh-*` peer 范围为 `>=0.2.1-alpha.2`，`@deepseek-ai/cordis` peer 范围为 `>=4.0.5-alpha.1 <5.0.0`；开发依赖仍固定在 `0.2.1-alpha.2` 列车（Cordis `~4.0.5-alpha.1`）以保护基准构建。刻意不声明 `engines.dsh`，使两代宿主都按同一份 peer 列表判定兼容性。这个范围是安装声明，不是范围内所有版本均已测试的承诺。检查当前事实时，以 `package.json` 和具体构建的验证记录为准。

### 何时复现新版问题

自插件 0.5.4 起只固定回归最低版，更高版本尽力兼容。上游发版无需逐版测试。收到不兼容反馈后收集插件版本、宿主精确构建、平台、安装方式及脱敏错误，在一次性 profile 按需复现，区分安装拒绝、加载失败与功能回归。仅在决定晋升推荐版时走下方完整候选流程。

最低版与 0.4.0-rc.1 的 `packages/boot/app-boot/src/plugin-compatibility.ts` 都用运行时版本逐项匹配 DSH peer，启用 `includePrerelease: true`。最低版看 peer，后者优先看 `engines.dsh`。按这两套规则，0.2.1-alpha.1 被拒绝，0.2.1-alpha.2、0.4.0-rc.2 和 0.4.0 均通过。包管理器的预发布匹配、其他依赖和运行时接口仍可能影响安装或加载。旧包保留原声明，见 [0.5.3 历史验收](validation-2026-12-29-0.5.3.md)。

### 已验证候选目标：DSH 0.4.0-rc.1（插件 0.5.2）

`0.5.2` 在真实宿主验证后扩展 peer 声明以包含 `0.4.0-rc.1`，针对已核实的公开接口变化做双版本兼容，不提高最低要求、不使用版本豁免：

- 根上下文改用 `ctx[Symbol.for('cordis.root')]`（`0.2.2-rc.2` Cordis 变更），`rootContextOf` 在 `0.2.1-alpha.2` 回退旧 `.root` 属性。
- 测试上下文在支持时用 `ProfileContext.overlayPaths`（`0.2.2-rc.3`），旧宿主继续用 `overlays`。DSH `0.4.0-rc.1` 的公开 `configEditor` 会把 home 覆盖项写回 home 补丁（并删除与 bundle 继承值一致的冗余 home 路由覆盖）；启动命令行 overlay 仍阻止写入并返回阻挡结果。`0.2.1-alpha.2` 与 `0.2.1-rc.2` 对 home／overlay 写入均拒绝。确认界面文案已说明两种行为。
- 客户端卡片在声明了 `plugins.bundle.config` 的宿主（DSH `0.4.0-rc.1`）注册到 bundle 详情页（key 为 `dsh-search-proxy`），在旧宿主回退 `plugins.item`（id 为 `web-search-searxng`）。
- 显式开启的抓取备用接受 `0.2.2-rc.1` 新增的 7 个传输错误码（`WEB_FETCH_DNS_FAILED` 等）以及原 `WEB_FETCH_TIMEOUT`、`WEB_PROVIDER_ERROR`；URL、重定向、内容类型与大小等安全策略拒绝仍绝不触发付费重试。
- 直连官方 API 备用同时兼容新版按操作拆分的配置字段（`searchBaseURL`／`searchApiKeyEnv`、`fetchBaseURL`／`fetchApiKeyEnv`）与旧 `baseURL`／`apiKeyEnv`。`0.4.0-rc.1` 仍无 `web.searchWithProvider`，旧 `allowOfficialFallback` 仍按能力缺失明确失败、不发官方请求；付费 API 开关默认全部关闭。

### DSH 0.2.1-rc.3 使用反馈（2026-10-26）

维护者确认当前插件在 DSH `0.2.1-rc.3` 上已实测可用。对话中未附宿主精确构建提交、系统／架构、命令日志和逐项覆盖范围，因此这是维护者的实测反馈，不表示本次文档维护重新执行了完整组合与发布验收。

`rc.3` 的完整可复现验证记录补齐后，再按本约定决定是否晋升推荐版；不把这一反馈扩展为其他版本或所有平台均已验证。

## 哪些改动需要检查

代码、依赖、构建、bundle、安装流程变更应通过现有 CI。以下改动还应在合并前运行真实宿主组合测试：Web 服务接口、设置保存、客户端注入或 RPC、凭据读写、子进程接口、启停清理、配置层优先级、搜索路由及官方备用。发布前无论是否扩大宿主范围，都执行下面的发布检查。

只修改文档时，检查链接、版本号、命令和支持状态是否一致；不要求重新下载运行环境或运行上游真实搜索。

## 分层测试方案

| 层级 | 检查内容 | 执行要求与当前工具 |
|---|---|---|
| 插件回归 | 类型、提供方、取消／重定向、鉴权、设置卡控制器、构建产物 | 代码更新运行 `typecheck`、`test`、`build`。现有 CI 在 Linux、macOS、Windows 的 Node 24 上执行。 |
| 真实宿主组合 | 加载 bundle、真实配置层、宿主设置／凭据、路由、启用禁用、卸载、结果限制 | 每个最低／推荐宿主运行 `test:host`；接口相关变更合并前运行，所有发布必跑。 |
| 托管服务 | 空缓存准备、HTTP 就绪、缓存重启、停止与插件退出清理 | 现有三系统 CI 执行 `test:managed`，用 `SEARXNG_SMOKE_SEARCH=0` 隔离上游引擎波动。它使用开发依赖中的公共子进程提供方，不能代替整套宿主组合验证。 |
| 发布包与设置页 | 实际 tarball 安装、标准 Web profile 启动、卡片渲染、保存、测试搜索、启停 | 每次发布在最低／推荐宿主的干净 profile 验证；至少记录一个系统上的完整 Web 流程，其他平台覆盖情况如实列出。 |
| 真实上游搜索 | 自托管或外部实例实际返回可引用来源 | 发布前至少完成一次有联网条件的验证，使用 `test:e2e` 或默认 `test:managed`；上游限流／引擎故障单独诊断，不能直接归因于宿主不兼容。 |

Node 最低声明为 `22.19`，当前 CI 只跑 Node 24。建议后续增加 Linux + Node `22.19.0` 的类型检查、单元测试与构建，Node 24 继续承担三系统托管生命周期测试。增加前不得声称这一 Node 组合已通过 CI。

### 可复现的本地命令

先准备固定版本、无本地修改且已构建的宿主。首次准备可在一次性目录执行以下 macOS/Linux shell 示例；Windows 使用相应路径和环境变量语法：

```sh
git clone --depth 1 --branch dsh-v0.2.1-alpha.2 https://github.com/deepseek-ai/deepseek-harness.git /tmp/dsh-host-0.2.1-alpha.2
git -C /tmp/dsh-host-0.2.1-alpha.2 rev-parse HEAD
git -C /tmp/dsh-host-0.2.1-alpha.2 status --short
pnpm --dir /tmp/dsh-host-0.2.1-alpha.2 install --frozen-lockfile
pnpm --dir /tmp/dsh-host-0.2.1-alpha.2 run build
```

确认提交符合上面的约定；构建宿主使用其 `packageManager` 声明的 pnpm 版本。若已有符合约定的已构建 checkout，可复用，无需每次重建宿主。回到本插件目录，使用本项目所需的 pnpm 执行：

```sh
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm test
pnpm run build
DSH_SOURCE_ROOT=/tmp/dsh-host-0.2.1-alpha.2 pnpm run test:host
SEARXNG_SMOKE_SEARCH=0 pnpm run test:managed
pnpm run release:pack
```

托管服务真实搜索或外部实例真实搜索任选符合实际部署的路径：

```sh
pnpm run test:managed
SEARXNG_BASE_URL=http://127.0.0.1:8080 pnpm run test:e2e
```

后一命令要求该外部实例已运行且开启 JSON；它不会自动启动实例。真实搜索需联网。CI 的 `SEARXNG_SMOKE_SEARCH=0` 结果不能代替真实搜索结果。

### 发布包与 Web 卡片验收

在每个目标宿主创建一次性标准 Web profile，用上一步实际生成的 tarball 绝对路径安装，记录完整命令与 tarball 校验和。不要复用开发目录软链接或用户真实 profile。宿主必须按目标版本的正常机制解析插件 peer，不能从插件开发目录借用基准版依赖。

1. 安装、启用并启动 profile：无缺失接口／注入错误，默认路由选择 SearXNG；更高优先级用户配置仍有效。
2. 本地模式：卡片准备至可用，自动端口正确；保存引擎／语言对下一次搜索生效；修改端口后重启，停止／退出后自有端口不可达。
3. 外部模式：无鉴权服务正常返回；受保护的本地测试端点拒绝缺少或错误凭据，正确自定义请求头后成功。密钥不出现在普通配置或读取响应，切换地址／挂载路径／头名后不复用原目标凭据；本地模式与官方备用不携带实例凭据。
4. 禁用、重新启用和卸载：路由按剩余配置层恢复，设置按设计保留，没有遗留自有服务进程。
5. 搜索失败与取消：明确报告错误；默认不调用付费提供方。官方备用能力按目标宿主的公开接口测试，缺失时说明限制，不能让测试通过修改宿主私有实现。

## 仅在晋升推荐版时扩展矩阵

1. 读取上游发布说明，重点检查 `ctx.web`、settings、credentials、subprocess、client 注入、RPC 和 bundle 机制。记录候选精确版本／标签／提交。
2. 在隔离宿主与 profile 中安装同一插件 tarball；候选不得改写基准宿主或真实用户配置。必要时用候选宿主的依赖做单独类型／构建检查，不能靠混用发布列车绕过 peer 问题。
3. 扩展真实组合测试为版本矩阵。当前 `tests/host-composition.mjs` 默认固定基准 `0.2.1-alpha.2`，只运行其 `targets` 表中显式审计的目标（由 `DSH_EXPECTED_VERSION` 选择）；源码 checkout 用 `DSH_SOURCE_ROOT`，打包运行时（普通文件系统下含 `node_modules` 的 `dsh` 目录，不在 `app.asar` 内）用 `DSH_RUNTIME_ROOT`。`targets` 表逐版本记录能力预期（`explicitSearch`、`overlayPaths`、`homeOverrideEditable`、`modernApis`）并保持原基准用例。macOS 上构建宿主源码须进入物理路径（`cd -P`）运行，避免 `/tmp` 软链接路径拆分 `tsrs` 模块身份。仅删除断言、跳过失败测试或改版本号不算兼容修复。
4. 对最低版和候选分别执行组合、发布包、Web 卡片与相关生命周期验证。候选如支持新的可选接口，分别测试成功路径和旧宿主的缺失能力路径。
5. 通过后更新本文件的版本角色、README、配置说明和对应的验证范围，留下新验证记录；未通过则记录未支持或受限的具体行为。

## 按变更复用验收结果

- 仅改验证记录、AGENTS.md 或 PR 模板时检查链接与表述。PR 和 main 推送跳过仅涉及这些文件的 CI。README 与随包文档会改变 tarball，仍跑 CI。分支推送不重复跑 PR，更新同一 PR 会取消旧任务。无 PR 时可手动触发。启用路径过滤前确认分支保护允许跳过工作流，否则保留 PR 触发并仅过滤 main 推送。
- 代码和工具变更在三系统执行类型、单测、构建及托管生命周期，Linux 额外检查 lib 差异。宿主相关改动按上表加真实组合。复用同一提交的成功结果。三系统并行期间即可下载 Linux 的 `release-<SHA>-<attempt>`，在本地并行开展宿主与 Web 验收。发布仍须三系统全部通过。
- 每次发布只选一个归档。CI 在 Linux 打包审计一次。本地构建可改用上方 `release:pack`，拒绝在已有 tgz 的目录打包，另选目录可用 `pnpm run release:pack /绝对路径`。下载后核对日志中的 SHA-256，安装、分发和改名都复用同一文件。只有证据等包外变更时，用 `git diff --exit-code "$BUILD_SHA" HEAD -- . ':(exclude)docs/validation-*.md'` 确认仅记录变化，保留构建提交与最终提交。包内容改变后重新验收。
- macOS/Linux 执行下方脚本。ALPHA 为已构建宿主的绝对目录，PKG 为已核对哈希的本次 tgz 绝对路径，ENDPOINT 为卡片显示的本轮地址。它校验归档、创建独立 DSH_HOME、安装并逐文件比较，启动 Web 两次，卸载并比对补丁。按上文清单手动验收卡片，每轮完成后按 Ctrl-C，确认端口释放。首次托管就绪时复用该回环实例运行一次真实 E2E，非空来源断言保留。默认查询为空时记录失败与引擎状态，仅用可用引擎定向复查一次，仍无来源时标记待验。避免反复重建空缓存。临时目录由维护者检查后清理，勿公开带令牌的 Web 地址。

```sh
sh scripts/check-web.sh "$ALPHA/apps/cli/lib/bin.js" "$PKG"
# In another terminal during the first Web session:
SEARXNG_BASE_URL="$ENDPOINT" pnpm run test:e2e

# 仅在默认查询为空且实例支持 Bing 时复查
SEARXNG_BASE_URL="$ENDPOINT" SEARXNG_E2E_ENGINES=bing pnpm run test:e2e
```

## 发布证据模板

每次发布创建 `docs/validation-YYYY-MM-DD-<插件版本>.md`，至少写入：

```text
插件版本与提交；tarball 文件与 SHA-256：
宿主精确版本、标签与提交；是否未打补丁：
OS／架构、Node 与 pnpm：
类型检查／单元测试／构建：命令、结果、日志或 CI 链接
真实组合测试：命令、结果
发布包安装与 Web 卡片：profile、步骤、结果
托管生命周期与真实搜索：分别记录结果
官方备用能力及行为：
跳过、失败、未覆盖项及原因：
```

证据对应具体插件构建与宿主组合。历史验证可以证明历史版本行为，不能自动证明新发布通过。支持范围外的 CPU 架构、发行版、旧宿主与新候选不得写成已验证。
