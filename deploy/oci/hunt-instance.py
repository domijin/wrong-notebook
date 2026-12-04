#!/usr/bin/env python3
"""24/7 adaptive OCI VM.Standard.A1.Flex capacity hunter & post-launch verifier.

Replaces slow Resource Manager Terraform polling (~40s/try, 8 tries/night) with
direct OCI Compute SDK calls (~0.12s capacity report, ~0.65s launch_instance),
adaptive 429 backoff, idempotent duplicate-instance protection, and automatic
public IP + SSH readiness verification.
"""

from __future__ import annotations

import argparse
import json
import os
import random
import signal
import socket
import subprocess
import sys
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

OCI_CLI_PYTHON = "/opt/homebrew/opt/oci-cli/libexec/bin/python3"

try:
    import oci
except ImportError:
    if Path(OCI_CLI_PYTHON).exists() and Path(sys.executable) != Path(OCI_CLI_PYTHON):
        os.execv(OCI_CLI_PYTHON, [OCI_CLI_PYTHON, *sys.argv])
    raise


DEFAULT_REGION = "us-sanjose-1"
DEFAULT_AD = "DAlc:US-SANJOSE-1-AD-1"
DEFAULT_FAULT_DOMAINS = ("FAULT-DOMAIN-1", "FAULT-DOMAIN-2", "FAULT-DOMAIN-3")
DEFAULT_SUBNET_ID = (
    "ocid1.subnet.oc1.us-sanjose-1."
    "aaaaaaaaavxhrgmdo23czzgedpxixcppkh76tpyxhi2wo5uv7ly4nw7655sq"
)
DEFAULT_IMAGE_ID = (
    "ocid1.image.oc1.us-sanjose-1."
    "aaaaaaaahvyjgcnzioecv3gguwui7mq5a4fcjol7b2q54cwvwatmhx2ducoq"
)
DEFAULT_SSH_KEYS = (
    "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIBo0qZJ6/2y9jBlLQX5D6gXOCr0zKxJmUS/r0olU5deZ minion.jin@icloud.com\n"
    "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIBoiiR58SYpsAEzLHSwVOLuHG1DNV8EM2wY0Xf+oA+8Z macbook-life"
)
ACTIVE_INSTANCE_STATES = {
    "MOVING",
    "PROVISIONING",
    "STARTING",
    "RUNNING",
    "STOPPING",
    "STOPPED",
    "CREATING_IMAGE",
}

_STOP_REQUESTED = False


def _handle_signal(signum, _frame):
    global _STOP_REQUESTED
    _STOP_REQUESTED = True
    log(f"Received signal {signum}; stopping after current step.")


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def log(msg: str) -> None:
    print(f"[{utc_now()}] {msg}", flush=True)


def sleep_interruptible(seconds: float) -> None:
    deadline = time.monotonic() + max(0.0, seconds)
    while not _STOP_REQUESTED:
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            return
        time.sleep(min(remaining, 2.0))


def notify_macos(title: str, message: str) -> None:
    if sys.platform != "darwin":
        return
    try:
        script = (
            f'display notification {json.dumps(message)} '
            f'with title {json.dumps(title)}'
        )
        subprocess.run(
            ["osascript", "-e", script],
            check=False,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=5,
        )
    except Exception:
        pass


def env_float(name: str, default: float) -> float:
    raw = os.environ.get(name, "").strip()
    return float(raw) if raw else default


def env_int(name: str, default: int) -> int:
    raw = os.environ.get(name, "").strip()
    return int(raw) if raw else default


def is_capacity_error(err: oci.exceptions.ServiceError) -> bool:
    text = f"{err.code or ''} {err.message or ''}".lower()
    return (
        "out of host capacity" in text
        or "out of capacity" in text
        or "outofhostcapacity" in text
        or "outofcapacity" in text
    )


def is_rate_limit_error(err: oci.exceptions.ServiceError) -> bool:
    text = f"{err.code or ''} {err.message or ''}".lower()
    return (
        err.status == 429
        or "toomanyrequests" in text
        or "too many requests" in text
    )


def is_transient_service_error(err: oci.exceptions.ServiceError) -> bool:
    return err.status in (408, 502, 503, 504)


def build_launch_details(
    *,
    compartment_id: str,
    availability_domain: str,
    subnet_id: str,
    image_id: str,
    display_name: str,
    hostname_label: str,
    ssh_authorized_keys: str,
    ocpus: float,
    memory_gb: float,
    fault_domain: str | None = None,
) -> oci.core.models.LaunchInstanceDetails:
    plugins = [
        ("Vulnerability Scanning", "DISABLED"),
        ("OS Management Hub Agent", "DISABLED"),
        ("Management Agent", "DISABLED"),
        ("Custom Logs Monitoring", "ENABLED"),
        ("Compute RDMA GPU Monitoring", "DISABLED"),
        ("Compute Instance Run Command", "ENABLED"),
        ("Compute Instance Monitoring", "ENABLED"),
        ("Compute HPC RDMA Auto-Configuration", "DISABLED"),
        ("Compute HPC RDMA Authentication", "DISABLED"),
        ("Cloud Guard Workload Protection", "ENABLED"),
        ("Block Volume Management", "DISABLED"),
        ("Bastion", "DISABLED"),
    ]
    return oci.core.models.LaunchInstanceDetails(
        availability_domain=availability_domain,
        compartment_id=compartment_id,
        display_name=display_name,
        fault_domain=fault_domain,
        shape="VM.Standard.A1.Flex",
        shape_config=oci.core.models.LaunchInstanceShapeConfigDetails(
            ocpus=float(ocpus),
            memory_in_gbs=float(memory_gb),
        ),
        source_details=oci.core.models.InstanceSourceViaImageDetails(
            source_type="image",
            image_id=image_id,
        ),
        create_vnic_details=oci.core.models.CreateVnicDetails(
            subnet_id=subnet_id,
            assign_public_ip=True,
            assign_private_dns_record=True,
            assign_ipv6_ip=False,
            display_name=hostname_label,
            hostname_label=hostname_label,
        ),
        availability_config=oci.core.models.LaunchInstanceAvailabilityConfigDetails(
            recovery_action="RESTORE_INSTANCE",
        ),
        instance_options=oci.core.models.InstanceOptions(
            are_legacy_imds_endpoints_disabled=True,
        ),
        is_pv_encryption_in_transit_enabled=True,
        metadata={"ssh_authorized_keys": ssh_authorized_keys},
        agent_config=oci.core.models.LaunchInstanceAgentConfigDetails(
            is_management_disabled=False,
            is_monitoring_disabled=False,
            plugins_config=[
                oci.core.models.InstanceAgentPluginConfigDetails(
                    name=name, desired_state=state
                )
                for name, state in plugins
            ],
        ),
    )


def find_existing_a1_instance(
    compute: oci.core.ComputeClient,
    compartment_id: str,
    display_name: str,
) -> oci.core.models.Instance | None:
    instances = oci.pagination.list_call_get_all_results(
        compute.list_instances,
        compartment_id=compartment_id,
    ).data
    for inst in instances:
        if inst.lifecycle_state not in ACTIVE_INSTANCE_STATES:
            continue
        if inst.shape == "VM.Standard.A1.Flex" or inst.display_name == display_name:
            return inst
    return None


def check_a1_quota(
    limits: oci.limits.LimitsClient,
    compartment_id: str,
    availability_domain: str,
    min_ocpus: float,
    min_memory_gb: float,
) -> None:
    core_avail = limits.get_resource_availability(
        service_name="compute",
        limit_name="standard-a1-core-count",
        compartment_id=compartment_id,
        availability_domain=availability_domain,
    ).data
    mem_avail = limits.get_resource_availability(
        service_name="compute",
        limit_name="standard-a1-memory-count",
        compartment_id=compartment_id,
        availability_domain=availability_domain,
    ).data
    avail_cores = core_avail.available or 0
    avail_mem = mem_avail.available or 0
    log(
        f"Quota check ({availability_domain}): "
        f"A1 cores available={avail_cores} used={core_avail.used}, "
        f"memory_gb available={avail_mem} used={mem_avail.used}"
    )
    if avail_cores < min_ocpus or avail_mem < min_memory_gb:
        raise RuntimeError(
            f"Insufficient A1 quota: need >= {min_ocpus} OCPU / {min_memory_gb} GB, "
            f"available={avail_cores} OCPU / {avail_mem} GB"
        )


def probe_capacity_report(
    compute: oci.core.ComputeClient,
    compartment_id: str,
    availability_domain: str,
    shape_tiers: list[tuple[float, float]],
    fault_domains: tuple[str, ...],
) -> list[tuple[float, float, str]]:
    """Return list of (ocpus, memory_gb, fault_domain) currently AVAILABLE."""
    items = []
    for ocpus, mem in shape_tiers:
        for fd in fault_domains:
            items.append(
                oci.core.models.CreateCapacityReportShapeAvailabilityDetails(
                    fault_domain=fd,
                    instance_shape="VM.Standard.A1.Flex",
                    instance_shape_config=oci.core.models.CapacityReportInstanceShapeConfig(
                        ocpus=float(ocpus),
                        memory_in_gbs=float(mem),
                    ),
                )
            )
    rep = compute.create_compute_capacity_report(
        oci.core.models.CreateComputeCapacityReportDetails(
            compartment_id=compartment_id,
            availability_domain=availability_domain,
            shape_availabilities=items,
        )
    ).data
    hits: list[tuple[float, float, str]] = []
    for entry in rep.shape_availabilities:
        if entry.availability_status == "AVAILABLE":
            sc = entry.instance_shape_config
            hits.append((float(sc.ocpus), float(sc.memory_in_gbs), entry.fault_domain))
    return hits


def ensure_running_and_public_ip(
    compute: oci.core.ComputeClient,
    vnet: oci.core.VirtualNetworkClient,
    compartment_id: str,
    instance_id: str,
    ready_file: Path | None,
) -> dict:
    log(f"Waiting for instance {instance_id} to reach RUNNING...")
    instance = None
    for _ in range(90):
        instance = compute.get_instance(instance_id).data
        if instance.lifecycle_state == "RUNNING":
            break
        if instance.lifecycle_state in ("TERMINATED", "TERMINATING"):
            raise RuntimeError(
                f"Instance {instance_id} entered {instance.lifecycle_state}"
            )
        time.sleep(10)
    else:
        raise RuntimeError(f"Instance {instance_id} did not reach RUNNING in 15m")

    attachments = oci.pagination.list_call_get_all_results(
        compute.list_vnic_attachments,
        compartment_id=compartment_id,
        instance_id=instance_id,
    ).data
    primary_vnic = None
    for att in attachments:
        if att.lifecycle_state != "ATTACHED":
            continue
        vnic = vnet.get_vnic(att.vnic_id).data
        if vnic.is_primary and vnic.lifecycle_state == "AVAILABLE":
            primary_vnic = vnic
            break
    if primary_vnic is None:
        raise RuntimeError(f"No primary AVAILABLE VNIC found for {instance_id}")

    public_ip = primary_vnic.public_ip
    if not public_ip:
        log("VNIC has no public IP yet; creating ephemeral public IP...")
        priv_ips = oci.pagination.list_call_get_all_results(
            vnet.list_private_ips,
            vnic_id=primary_vnic.id,
        ).data
        primary_priv = next(p for p in priv_ips if p.is_primary)
        created = vnet.create_public_ip(
            oci.core.models.CreatePublicIpDetails(
                compartment_id=primary_priv.compartment_id,
                lifetime="EPHEMERAL",
                private_ip_id=primary_priv.id,
            )
        ).data
        public_ip = created.ip_address

    ssh_reachable = False
    log(f"Probing TCP/22 on {public_ip} (up to 90s for cloud-init/sshd)...")
    for _ in range(18):
        try:
            with socket.create_connection((public_ip, 22), timeout=5):
                ssh_reachable = True
                break
        except OSError:
            time.sleep(5)

    ocpus = instance.shape_config.ocpus if instance.shape_config else None
    mem = instance.shape_config.memory_in_gbs if instance.shape_config else None
    result = {
        "instance_id": instance.id,
        "display_name": instance.display_name,
        "region": instance.region,
        "availability_domain": instance.availability_domain,
        "fault_domain": instance.fault_domain,
        "shape": instance.shape,
        "ocpus": ocpus,
        "memory_in_gbs": mem,
        "public_ip": public_ip,
        "private_ip": primary_vnic.private_ip,
        "ssh_command": f"ssh -i <private-key> ubuntu@{public_ip}",
        "ssh_port_22_reachable": ssh_reachable,
        "ready_at_utc": utc_now(),
    }
    if ready_file is not None:
        ready_file.parent.mkdir(parents=True, exist_ok=True)
        ready_file.write_text(json.dumps(result, indent=2) + "\n")

    log(f"SUCCESS: RUNNING instance={instance.id} ({ocpus} OCPU / {mem} GB, {instance.fault_domain})")
    log(f"Public IP: {public_ip}")
    log(f"SSH: ssh -i <private-key> ubuntu@{public_ip} (port22_reachable={ssh_reachable})")
    notify_macos(
        "OCI A1 Instance Ready",
        f"IP {public_ip} ({ocpus} OCPU / {mem} GB) — SSH port 22 {'open' if ssh_reachable else 'pending'}",
    )
    return result


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Hunt OCI VM.Standard.A1.Flex capacity")
    p.add_argument("--once", action="store_true", help="Run one cycle and exit")
    p.add_argument("--dry-run", action="store_true", help="Run preflight and capacity report only")
    return p.parse_args()


def main() -> int:
    signal.signal(signal.SIGTERM, _handle_signal)
    signal.signal(signal.SIGINT, _handle_signal)
    args = parse_args()

    profile = os.environ.get("OCI_PROFILE", "DEFAULT")
    cfg = oci.config.from_file(profile_name=profile)
    region = os.environ.get("OCI_REGION") or os.environ.get("REGION") or cfg.get("region") or DEFAULT_REGION
    cfg["region"] = region

    compartment_id = os.environ.get("COMPARTMENT_ID") or cfg["tenancy"]
    availability_domain = os.environ.get("AVAILABILITY_DOMAIN") or DEFAULT_AD
    subnet_id = os.environ.get("SUBNET_ID") or DEFAULT_SUBNET_ID
    image_id = os.environ.get("IMAGE_ID") or DEFAULT_IMAGE_ID
    display_name = os.environ.get("DISPLAY_NAME") or "wrong-notebook"
    hostname_label = os.environ.get("HOSTNAME_LABEL") or "wrong-notebook"
    ssh_keys = os.environ.get("SSH_AUTHORIZED_KEYS") or DEFAULT_SSH_KEYS

    target_ocpus = env_float("TARGET_OCPUS", 2.0)
    target_memory_gb = env_float("TARGET_MEMORY_GB", 12.0)
    fallback_ocpus = env_float("FALLBACK_OCPUS", 1.0)
    fallback_memory_gb = env_float("FALLBACK_MEMORY_GB", 6.0)

    report_interval_sec = env_float("REPORT_INTERVAL_SEC", 25.0)
    report_jitter_sec = env_float("REPORT_JITTER_SEC", 5.0)
    launch_every_n_cycles = max(1, env_int("LAUNCH_EVERY_N_CYCLES", 4))
    max_hours = env_float("MAX_HOURS", 0.0)  # 0 = run until found
    heartbeat_sec = env_float("HEARTBEAT_SEC", 900.0)
    ready_file_raw = os.environ.get("READY_FILE", "").strip()
    ready_file = Path(ready_file_raw) if ready_file_raw else None

    # Use default retry strategy on metadata/post-launch clients, NoneRetryStrategy on hunter.
    compute_safe = oci.core.ComputeClient(cfg)
    compute_fast = oci.core.ComputeClient(cfg, retry_strategy=oci.retry.NoneRetryStrategy())
    vnet = oci.core.VirtualNetworkClient(cfg)
    limits = oci.limits.LimitsClient(cfg)

    shape_tiers: list[tuple[float, float]] = []
    if (target_ocpus, target_memory_gb) != (fallback_ocpus, fallback_memory_gb):
        shape_tiers.append((target_ocpus, target_memory_gb))
    shape_tiers.append((fallback_ocpus, fallback_memory_gb))

    log(
        f"Starting OCI A1 hunter: region={region} ad={availability_domain} "
        f"tiers={shape_tiers} report_interval={report_interval_sec}s±{report_jitter_sec}s "
        f"direct_launch_every={launch_every_n_cycles} cycles (~{report_interval_sec * launch_every_n_cycles:.0f}s)"
    )

    # 1. Idempotency check: reuse existing non-terminated instance if present.
    while not _STOP_REQUESTED:
        try:
            existing = find_existing_a1_instance(compute_safe, compartment_id, display_name)
            break
        except (oci.exceptions.RequestException, OSError) as exc:
            log(f"Startup list_instances network error ({exc}); retrying in 15s...")
            sleep_interruptible(15.0)
    else:
        return 0

    if existing is not None:
        log(
            f"Found existing instance {existing.id} "
            f"(name={existing.display_name}, state={existing.lifecycle_state}); skipping launch."
        )
        if args.dry_run:
            return 0
        ensure_running_and_public_ip(compute_safe, vnet, compartment_id, existing.id, ready_file)
        return 0

    # 2. Quota check before looping.
    while not _STOP_REQUESTED:
        try:
            check_a1_quota(limits, compartment_id, availability_domain, fallback_ocpus, fallback_memory_gb)
            break
        except RuntimeError as exc:
            log(f"FATAL: {exc}")
            notify_macos("OCI A1 Hunter Stopped", str(exc))
            return 2
        except (oci.exceptions.RequestException, OSError) as exc:
            log(f"Startup quota check network error ({exc}); retrying in 15s...")
            sleep_interruptible(15.0)
    if _STOP_REQUESTED:
        return 0

    start_mono = time.monotonic()
    last_heartbeat = start_mono
    cycle = 0
    report_count = 0
    launch_count = 0
    rate_limit_count = 0
    clean_streak = 0
    interval_multiplier = 1.0
    backoff_sec = 0.0
    pending_retry_token: str | None = None

    def try_launch(ocpus: float, mem_gb: float, fault_domain: str | None) -> tuple[str, str | None]:
        """Attempt one launch_instance. Returns (status, instance_id_or_none)."""
        nonlocal launch_count, pending_retry_token, rate_limit_count, clean_streak
        if args.dry_run:
            log(f"[DRY-RUN] Would call launch_instance({ocpus}/{mem_gb}, fd={fault_domain})")
            return ("DRY_RUN", None)

        token = pending_retry_token or uuid.uuid4().hex
        details = build_launch_details(
            compartment_id=compartment_id,
            availability_domain=availability_domain,
            subnet_id=subnet_id,
            image_id=image_id,
            display_name=display_name,
            hostname_label=hostname_label,
            ssh_authorized_keys=ssh_keys,
            ocpus=ocpus,
            memory_gb=mem_gb,
            fault_domain=fault_domain,
        )
        launch_count += 1
        try:
            resp = compute_fast.launch_instance(details, opc_retry_token=token)
            pending_retry_token = None
            return ("CREATED", resp.data.id)
        except oci.exceptions.ServiceError as err:
            if is_capacity_error(err):
                pending_retry_token = None
                return ("NO_CAPACITY", None)
            if is_rate_limit_error(err):
                pending_retry_token = None
                rate_limit_count += 1
                clean_streak = 0
                return ("RATE_LIMITED", None)
            if is_transient_service_error(err):
                # Keep retry token in case OCI processed the create before 502/503/504.
                pending_retry_token = token
                log(f"Transient launch ServiceError status={err.status} code={err.code}: {err.message}")
                return ("TRANSIENT", None)
            pending_retry_token = None
            raise
        except (oci.exceptions.RequestException, OSError) as exc:
            # Ambiguous transport failure: keep token AND check existing instances next.
            pending_retry_token = token
            log(f"Transient launch network error: {exc}")
            return ("TRANSIENT", None)

    while not _STOP_REQUESTED:
        if max_hours > 0 and (time.monotonic() - start_mono) >= max_hours * 3600:
            log(f"Reached MAX_HOURS={max_hours}; stopping.")
            return 3

        cycle += 1

        # If a previous launch had an ambiguous network/5xx failure, verify no instance was created.
        if pending_retry_token is not None:
            try:
                existing = find_existing_a1_instance(compute_safe, compartment_id, display_name)
                if existing is not None:
                    log(f"Previous uncertain launch actually succeeded: {existing.id}")
                    ensure_running_and_public_ip(
                        compute_safe, vnet, compartment_id, existing.id, ready_file
                    )
                    return 0
            except Exception as exc:
                log(f"Warning: list_instances check failed ({exc}); sleeping 30s")
                sleep_interruptible(30.0)
                continue

        # Phase A: Fast multi-FD capacity report across 2/12 and 1/6.
        hits: list[tuple[float, float, str]] = []
        hit_429 = False
        hit_transient = False
        try:
            report_count += 1
            hits = probe_capacity_report(
                compute_fast,
                compartment_id,
                availability_domain,
                shape_tiers,
                DEFAULT_FAULT_DOMAINS,
            )
            clean_streak += 1
        except oci.exceptions.ServiceError as err:
            if is_rate_limit_error(err):
                hit_429 = True
                rate_limit_count += 1
                clean_streak = 0
            elif is_transient_service_error(err):
                hit_transient = True
                log(f"Transient capacity_report ServiceError status={err.status}: {err.message}")
            else:
                log(f"FATAL capacity_report error status={err.status} code={err.code}: {err.message}")
                notify_macos("OCI A1 Hunter Fatal Error", f"{err.code}: {err.message}")
                return 2
        except (oci.exceptions.RequestException, OSError) as exc:
            hit_transient = True
            log(f"Transient capacity_report network error: {exc}")

        # Phase B: Launch immediately on capacity hit, OR periodic direct fallback launch.
        if not hit_429 and not hit_transient:
            launch_plans: list[tuple[float, float, str | None]] = []
            if hits:
                log(f"CAPACITY HIT reported! {hits}")
                best_ocpus, best_mem, best_fd = hits[0]
                for plan in (
                    (best_ocpus, best_mem, best_fd),
                    (best_ocpus, best_mem, None),
                    (fallback_ocpus, fallback_memory_gb, None),
                ):
                    if plan not in launch_plans:
                        launch_plans.append(plan)
            elif cycle % launch_every_n_cycles == 0:
                launch_plans.append((fallback_ocpus, fallback_memory_gb, None))

            for idx, (ocpus, mem_gb, fd) in enumerate(launch_plans):
                if idx > 0:
                    sleep_interruptible(1.0)
                try:
                    status, inst_id = try_launch(ocpus, mem_gb, fd)
                except oci.exceptions.ServiceError as err:
                    log(f"FATAL launch error status={err.status} code={err.code}: {err.message}")
                    notify_macos("OCI A1 Hunter Fatal Error", f"{err.code}: {err.message}")
                    return 2

                if status == "CREATED" and inst_id:
                    ensure_running_and_public_ip(
                        compute_safe, vnet, compartment_id, inst_id, ready_file
                    )
                    return 0
                if status == "RATE_LIMITED":
                    hit_429 = True
                    break
                if status == "TRANSIENT":
                    hit_transient = True
                    break

        if args.once or args.dry_run:
            log(
                f"Single-cycle run finished (reports={report_count}, launches={launch_count}, "
                f"429s={rate_limit_count})."
            )
            return 0

        # Phase C: Adaptive pacing & backoff.
        if hit_429:
            backoff_sec = min(900.0, max(180.0, backoff_sec * 2.0 if backoff_sec else 180.0))
            interval_multiplier = min(3.0, interval_multiplier * 1.25)
            wait_sec = backoff_sec + random.uniform(0.0, 30.0)
            log(
                f"429 TooManyRequests (#{rate_limit_count}); backing off {wait_sec:.0f}s "
                f"(interval_multiplier={interval_multiplier:.2f}x)"
            )
            sleep_interruptible(wait_sec)
            continue

        if hit_transient:
            wait_sec = random.uniform(30.0, 60.0)
            sleep_interruptible(wait_sec)
            continue

        backoff_sec = 0.0
        if clean_streak >= 20 and interval_multiplier > 1.0:
            interval_multiplier = max(1.0, interval_multiplier * 0.9)
            clean_streak = 0

        now_mono = time.monotonic()
        if now_mono - last_heartbeat >= heartbeat_sec:
            elapsed_h = (now_mono - start_mono) / 3600.0
            log(
                f"Heartbeat: uptime={elapsed_h:.2f}h cycles={cycle} "
                f"reports={report_count} launches={launch_count} 429s={rate_limit_count} "
                f"pacing={interval_multiplier:.2f}x"
            )
            last_heartbeat = now_mono

        jitter = random.uniform(-report_jitter_sec, report_jitter_sec)
        wait_sec = max(10.0, report_interval_sec * interval_multiplier + jitter)
        sleep_interruptible(wait_sec)

    log("Stopped cleanly on signal.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
