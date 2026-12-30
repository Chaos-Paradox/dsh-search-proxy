# 0.5.4 发布验收（2026-12-30 UTC）

构建提交 [f7afc1ffe7dc030d1e08dbd9696f916117e031fc](https://github.com/Chaos-Paradox/dsh-search-proxy/commit/f7afc1ffe7dc030d1e08dbd9696f916117e031fc)，包含 7159ca2 的插件与流程变更。首次 CI 上传找不到隐藏路径，改用运行器临时目录后重新验收。[本轮 CI](https://github.com/Chaos-Paradox/dsh-search-proxy/actions/runs/52652124373) 使用 Node 24。发布提交另含此记录和包外验收脚本的补丁比较时点修正。

## 归档与版本准入

Linux 执行 `pnpm run release:pack "$RUNNER_TEMP/release"`，36 项通过审计。使用 `gh run download 52652124373 -n release-f7afc1ffe7dc030d1e08dbd9696f916117e031fc-1` 下载。版本文件 `dsh-search-proxy-0.5.4.tgz` 和固定名 `dsh-search-proxy.tgz` 使用同一归档。SHA-256 与 Linux 日志一致，均为 `53c03aa8c81c0024a98370ab7a3b2746b75b67ff668fa5b6c323d9ef5ae8c015`。

用 `tar -xOf "$PKG" package/package.json` 核对归档清单与源码一致。六项 DSH peer 全部为 `>=0.2.1-alpha.2`，Cordis 独立限制保留。用 Node 导入两套未修改的宿主源码中 `packages/boot/app-boot/src/plugin-compatibility.ts`，调用 `evaluatePluginCompatibility(manifest, {}, version)`。基准和 0.4.0-rc.1（a27af8b2726eccfcbdbffc1c79b5100248bb81bc）都拒绝 0.2.1-alpha.1，接受 0.2.1-alpha.2、0.3.0-beta.1、0.4.0-rc.2、0.4.0、1.0.0-alpha.1、2.0.0。以上为判断函数输入，实际组合仅测最低版。

## 最低版实测

macOS 27.2.1 arm64，Node v24.14.1，pnpm 11.7.0，未打补丁的 DSH 0.2.1-alpha.2（dsh-v0.2.1-alpha.2，d743267388641bc76f17c45ce8b4c231aed1d32c）。ALPHA 为已构建源码的物理目录，PKG 为下载的版本归档绝对路径，ENDPOINT 为卡片对应的临时托管地址。

```sh
node_modules/.bin/tsc --noEmit
node_modules/.bin/vitest run
pnpm run build
DSH_SOURCE_ROOT="$ALPHA" node tests/host-composition.mjs
SEARXNG_SMOKE_SEARCH=0 node tests/managed-smoke.mjs
sh scripts/check-web.sh "$ALPHA/apps/cli/lib/bin.js" "$PKG"
# 首轮 Web 运行期间另开终端
SEARXNG_BASE_URL="$ENDPOINT" node_modules/.bin/vitest run --config vitest.e2e.config.ts
```

- 类型、构建、273 项单测、19 项真实组合通过。宿主依赖有 source map 缺失提示。覆盖凭据、路由、禁用与恢复、取消、错误和默认付费路径保护。托管生命周期从首次许可、空缓存、HTTP 就绪到缓存重启、固定端口重启、停止与退出清理通过。
- 两次独立 DSH_HOME 安装均有 pnpm peer 提示，正常安装、逐文件比对并加载，无版本豁免。Playwright 的 Chromium 无头浏览器确认单张 v0.5.4 卡片、默认路由及付费备用关闭。首次确认启动后保存英语、Bing 和固定端口。卡片实搜 HTTP 200、10 个来源，未带实例凭据或调用官方备用。复用同一实例的真实 E2E 通过 1/1。
- 停止后端口不可达，重启正常。回环外部实例公开路径 200，受保护路径无凭据及错误凭据均 401，正确自定义头 200。验证路径、头名隔离、清除凭据与回到托管模式。再次启动保留设置和端口。
- 首轮脚本误将卡片保存前的空补丁与卸载后比较，差异为向导与保存设置。将快照移至卸载前，再用同一归档全程复测，卸载前后补丁字节一致。

更高宿主的完整运行、原生桌面窗口、其他系统的 Web 交互、Node 22.19、真实付费 API 和第三方市场分发均未验证。
