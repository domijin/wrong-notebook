# OCI Always Free A1（Direct Compute SDK + Resource Manager 兜底）

> **现状（2026-12-05）：** 实例已建好并在运行（2026-11-28 创建），wrong-notebook 自 2026-11 底起运行在这台 VM 上，经 Cloudflare Tunnel 对外；之前的 WSL 主机已不再运行它。2026-12-04 已调整到 **4 OCPU / 24 GB**（Always Free 上限），系统为 Ubuntu 26.04.1。访问方式见 `deploy/HOSTS.md`。下面的抢占脚本只在需要重建实例时使用。

San Jose（`us-sanjose-1`）的 `VM.Standard.A1.Flex` 经常 `Out of host capacity`。
抢占释放出来的容量窗口往往只有几十秒到几分钟，且该租户的 Always Free A1 配额为 **2 OCPU / 12 GB**。

## 当前配置

| 项 | 值 |
|----|-----|
| Region / AD | `us-sanjose-1` / `DAlc:US-SANJOSE-1-AD-1` |
| Stack OCID | `ocid1.ormstack.oc1.us-sanjose-1.amaaaaaas7aq4diax3z2x64jn3tjgy66ci5yirqu2rurqezl4dx5udibsdaq` |
| Shape | `VM.Standard.A1.Flex`（优先 **2 OCPU / 12 GB**，兜底 **1 OCPU / 6 GB**） |
| Image | Canonical Ubuntu 24.04 (`ocid1.image.oc1.us-sanjose-1.aaaaaaaahvyjgcnzioecv3gguwui7mq5a4fcjol7b2q54cwvwatmhx2ducoq`) |
| Subnet | `subnet-20261105-2151` |
| Public IP | Direct SDK 创建时直接 `assign_public_ip=true`；若缺失会自动补配 Ephemeral Public IP |
| SSH | 两把 ed25519（icloud + macbook-life） |

## 方案 A（推荐，常驻机器 / launchd）：`hunt-instance.py`

相比旧的 Resource Manager 方案（每次申请约 39 秒、每晚 22:30 仅试 8 次），`hunt-instance.py` 直接调用 OCI Python SDK：

- **24/7 混合探测**：每 `25s ± 5s` 用 `create_compute_capacity_report`（单次 ~0.12s）同时检查 3 个 Fault Domain 的 `2/12` 与 `1/6` 容量；命中 `AVAILABLE` 立刻 `launch_instance`（~0.65s）。同时每 4 轮（约 100s）执行一次无 FD 限定的直接 `launch_instance` 兜底。
- **幂等防重复**：启动及异常恢复前检查现有非 `TERMINATED` A1 实例，并携带 `opc_retry_token`。
- **自适应限流退避**：禁用 SDK 隐式重试（`NoneRetryStrategy`），遇到 `429 TooManyRequests` 时自动指数退避并拉大轮询间隔；对网络抖动自动重试不崩溃退出。
- **自动校验就绪**：实例 `RUNNING` 后校验公网 IP、探测 TCP/22，并发送 macOS 桌面通知。

本地调试：

```bash
./deploy/oci/hunt-instance.py --dry-run
./deploy/oci/hunt-instance.py --once
```

## 方案 B（Cloud Shell 兜底）：`cloud-shell-apply-until-capacity.sh`

如果在无持久化 API 密钥的 Cloud Shell 中使用 Resource Manager stack：

```bash
chmod +x cloud-shell-apply-until-capacity.sh
CONTINUOUS=1 CONTINUOUS_INTERVAL_SEC=120 ./cloud-shell-apply-until-capacity.sh
```

若仍需 `ensure-public-ip.py` 单独补配公网 IP：

```bash
python3 deploy/oci/ensure-public-ip.py
```

## 建好之后

1. 确认 Public IP 与 TCP/22 已通（或装好 Tailscale）
2. `ssh -i <key> ubuntu@<public-ip>`
3. 若拿到的是 `1 OCPU / 6 GB`，按需调整到 **2 OCPU / 12 GB**
4. 按仓库 `deploy/README.md` 部署 `wrong-notebook`
