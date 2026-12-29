# 0.5.3 发布验证记录（2026-12-29 UTC）

本次验证的插件代码为 [d2ec8040a8eaf1cac72afabbec8903c6c0acaa6d](https://github.com/Chaos-Paradox/dsh-search-proxy/commit/d2ec8040a8eaf1cac72afabbec8903c6c0acaa6d)。该提交将 `eeeade4` 合入 `0f6dab2`，包含重新构建的 `lib/`。发布标签 [v0.5.3](https://github.com/Chaos-Paradox/dsh-search-proxy/releases/tag/v0.5.3) 另含本记录。最低宿主、推荐宿主及 peer 声明范围保持不变。

## 发布物与环境

- `dsh-search-proxy-0.5.3.tgz` 与市场使用的 `dsh-search-proxy.tgz` 字节一致，SHA-256 均为 `b7c60436f0ccf025ddc536629331277f95abba7af6daaf776bbfb2bdf8795c25`。独立目录两次打包结果相同，包内 36 个文件通过发布审计。
- 本地为 macOS 27.2.1 arm64，pnpm 11.7.0。类型、单元、构建复查及宿主验收使用 Node v24.22.3。实际安装并发布的包使用 Node v26.8.2 打包。浏览器使用 Playwright 1.61.1 与 Chromium headless shell 1228。
- 在最终代码上用 Node v26.8.2 重新打包，与安装包逐字节相同。Node v24.22.3 的 gzip 字节不同，两份未压缩 tar 的 SHA-256 均为 `86b802bb4a02665101723867b8dc5717d2a4e5e01085321a25dca2c2b0f02a4f`。核对下载文件请使用上方压缩包的哈希。
- [合并代码的 GitHub Actions](https://github.com/Chaos-Paradox/dsh-search-proxy/actions/runs/52558429221) 在 Ubuntu、macOS、Windows 的 Node 24 上全部通过，包括构建、打包审计和不依赖真实引擎返回结果的托管生命周期检查。

## 组合测试

| 宿主 | 本次使用的未打补丁目标 | 结果 |
| --- | --- | --- |
| 最低及推荐 DSH 0.2.1-alpha.2 | `dsh-v0.2.1-alpha.2`，`d743267388641bc76f17c45ce8b4c231aed1d32c` | 19/19 |
| 候选 DSH 0.4.0-rc.1 源码 | `dsh-v0.4.0-rc.1`，`a27af8b2726eccfcbdbffc1c79b5100248bb81bc` | 19/19 |
| DSH 0.4.0-rc.1 官方桌面运行时 | 已提取的 darwin/arm64 运行时，`desktop-runtime.json` 确认版本与 Node 24.22.3。原应用构建标识 `ffc697bec91f2534da31a64de8202ae0f2deae60` 见[提取记录](validation-2026-12-29-0.5.2.md)，本轮未重新提取归档 | 19/19 |

两个源码目录均核对了 Git 提交与干净状态。运行以下命令时，`ALPHA`、`RC` 指向已构建的对应源码绝对路径，`DESKTOP` 指向提取的 `dsh` 目录。`CHECK` 为本轮临时验证目录的绝对路径。未设置宿主版本豁免。

```sh
pnpm install --frozen-lockfile --offline --store-dir "$HOME/Library/pnpm/store"
pnpm --config.verify-deps-before-run=false run typecheck
pnpm --config.verify-deps-before-run=false test
pnpm --config.verify-deps-before-run=false run build
git diff --exit-code -- lib
node_modules/.bin/tsc -p "$CHECK/candidate" --noEmit
pnpm --config.verify-deps-before-run=false pack --pack-destination "$CHECK/assets"
pnpm --config.verify-deps-before-run=false pack --pack-destination "$CHECK/pack2"
PKG="$CHECK/assets/dsh-search-proxy-0.5.3.tgz"
cmp "$PKG" "$CHECK/pack2/dsh-search-proxy-0.5.3.tgz"
node scripts/audit-release.mjs "$PKG"
npm_config_offline=true DSH_SOURCE_ROOT="$ALPHA" DSH_EXPECTED_VERSION=0.2.1-alpha.2 node tests/host-composition.mjs
npm_config_offline=true DSH_SOURCE_ROOT="$RC" DSH_EXPECTED_VERSION=0.4.0-rc.1 node tests/host-composition.mjs
npm_config_offline=true DSH_RUNTIME_ROOT="$DESKTOP" DSH_EXPECTED_VERSION=0.4.0-rc.1 node tests/host-composition.mjs
```

插件 27 个文件、273 项测试通过。重建后 `lib/` 无差异。候选类型检查目录使用本次 `src/` 与 `package.json` 副本，宿主包指向 0.4.0-rc.1 源码构建，使用对应 React 和 Node 类型，严格模式检查通过。Vite 报告部分宿主开发依赖缺少 source map。

三组真实组合测试均覆盖配置层优先级、路由恢复、凭据读写、失败与取消、禁用再启用、卸载、代理及运行记录。默认路径和取消请求不触发官方付费搜索。官方备用的独立开关、缺少能力和显式启用后的重试使用测试端点验证，未调用真实付费 API 或验证真实 OAuth。

## 实际发布包与 Web 卡片

两套全新 `DSH_HOME` 分别运行以下命令，使用标准 base/Web bundle。浏览器验收期间启动 Web 两次，每次结束后退出宿主，最后执行卸载。

```sh
for target in alpha desktop; do
  case "$target" in
    alpha) CLI="$ALPHA/apps/cli/lib/bin.js" ;;
    desktop) CLI="$DESKTOP/node_modules/@deepseek-ai/dsh/lib/bin.js" ;;
  esac
  export DSH_HOME="$CHECK/$target-home"
  unset SEARXNG_BASE_URL DEEPSEEK_API_KEY
  node "$CLI" plugin --profile web add "$PKG"
  node "$CLI" web --no-open --port 0 --host 127.0.0.1
  node "$CLI" web --no-open --port 0 --host 127.0.0.1
  node "$CLI" plugin --profile web remove dsh-search-proxy
done
```

1. 两次安装均有 pnpm peer 提示。安装文件均与包内 36 个文件逐一相同，宿主正常加载。各显示一张版本为 `0.5.3` 的卡片，路由为 `searxng` 与 `searxng-http`，默认付费备用关闭。
2. 自动模式无外部地址时进入本地托管。空缓存等待首次确认，点击「准备并启动」后自动分配回环端口，`/config` 返回 200。保存英语、Bing 和新固定端口后，测试搜索各返回 10 条来源，HTTP 200，未用鉴权或官方备用。
3. 停止后端口拒绝连接，重新启动复用固定端口。完整退出宿主后，Web 与托管端口均不可达。重新启动宿主，无需再点准备或启动，原端口与语言设置保留，`/config` 仍返回 200。
4. 在两套卡片上连接本轮临时回环测试端点。公开路径返回 200，受保护路径无凭据及错误凭据均返回 401，正确的自定义头返回 200。切换路径或头名后显示未保存凭据，切回原目标可移除凭据。密钥未出现在普通配置或卡片回显中。切回自动托管成功。
5. 再次退出后确认两组端口释放，卸载前后的 `cordis.patch.yml` 逐字节一致。未操作真实用户 profile，未启动原生 Electron 窗口。

## 托管与真实上游搜索

```sh
SEARXNG_SMOKE_SEARCH=0 node tests/managed-smoke.mjs
node tests/managed-smoke.mjs
SEARXNG_BASE_URL="$ENDPOINT" pnpm --config.verify-deps-before-run=false run test:e2e
SEARXNG_BASE_URL="$ENDPOINT" SEARXNG_E2E_ENGINES=bing pnpm --config.verify-deps-before-run=false run test:e2e
```

`ENDPOINT` 为上述一次性托管实例。跳过联网查询的生命周期检查通过，涵盖首次许可、空缓存准备、HTTP 就绪、缓存复用、重新挂载、固定端口重启、停止和退出清理。

**真实搜索有波动。** 完整托管检查三次均到达可用状态，但因默认引擎返回零条来源未通过非空断言（Node 26.8.2 一次，Node 24.22.3 两次）。未指定引擎的独立 E2E 也曾返回空结果。同一运行中实例对 `DeepSeek Harness GitHub` 的复查得到过 0 条和 20 条，后者原始 JSON 与提供方映射数量一致。上游状态包含限流、验证码及访问被拒。指定 Bing 的真实 E2E 通过 1/1，包含可引用的 HTTP(S) 来源。保留原非空断言及默认引擎配置。服务可用不保证每次查询都有结果。

其余宿主、Node 22.19、其他桌面系统上的完整 Web 流程及第三方市场实际分发未在本轮验证。
