#!/usr/bin/env python3
"""After a successful apply/launch, find the instance, ensure a public IP, and check SSH."""
import json
import os
import socket
import subprocess
import time

REGION = os.environ.get('REGION', 'us-sanjose-1')
STACK = os.environ.get(
    'STACK_ID',
    'ocid1.ormstack.oc1.us-sanjose-1.amaaaaaas7aq4diax3z2x64jn3tjgy66ci5yirqu2rurqezl4dx5udibsdaq',
)
COMPARTMENT_ID = os.environ.get('COMPARTMENT_ID', '')
ACTIVE_STATES = {'MOVING', 'PROVISIONING', 'STARTING', 'RUNNING', 'STOPPING', 'STOPPED'}


def oci(*args):
    return json.loads(subprocess.check_output(
        ['oci', *args, '--region', REGION], text=True, timeout=120))


def find_instance_id():
    state = oci('resource-manager', 'stack', 'get-stack-tf-state',
                '--stack-id', STACK, '--file', '-')
    ids = [i['attributes']['id'] for r in state.get('resources', [])
           if r.get('mode') == 'managed' and r['type'] == 'oci_core_instance'
           for i in r.get('instances', [])]
    if len(ids) == 1:
        return ids[0]
    comp = COMPARTMENT_ID or oci('resource-manager', 'stack', 'get', '--stack-id', STACK)['data']['compartment-id']
    instances = oci('compute', 'instance', 'list', '--compartment-id', comp, '--all').get('data', [])
    active = [inst for inst in instances if inst.get('lifecycle-state') in ACTIVE_STATES and inst.get('shape') == 'VM.Standard.A1.Flex']
    if len(active) == 1:
        return active[0]['id']
    raise RuntimeError(f'Expected exactly one active A1 instance (found {len(active)})')


def main():
    instance_id = find_instance_id()
    for _ in range(90):
        instance = oci('compute', 'instance', 'get', '--instance-id', instance_id)['data']
        if instance['lifecycle-state'] == 'RUNNING':
            break
        if instance['lifecycle-state'] in ('TERMINATED', 'TERMINATING'):
            raise RuntimeError('Instance is terminating')
        time.sleep(10)
    else:
        raise RuntimeError('Instance did not reach RUNNING within 15 minutes')

    vnics = oci('compute', 'instance', 'list-vnics', '--instance-id', instance_id, '--all')['data']
    vnic, = [v for v in vnics if v.get('is-primary') and v.get('lifecycle-state') == 'AVAILABLE']
    address = vnic.get('public-ip')
    if not address:
        ips = oci('network', 'private-ip', 'list', '--vnic-id', vnic['id'], '--all')['data']
        private, = [p for p in ips if p['is-primary']]
        public = oci('network', 'public-ip', 'create', '--compartment-id', private['compartment-id'],
                     '--lifetime', 'EPHEMERAL', '--private-ip-id', private['id'])['data']
        address = public['ip-address']

    ssh_ok = False
    for _ in range(18):
        try:
            with socket.create_connection((address, 22), timeout=5):
                ssh_ok = True
                break
        except OSError:
            time.sleep(5)

    print(f'RUNNING instance={instance_id}\nPublic IP: {address}\nSSH: ssh -i <private-key> ubuntu@{address}', flush=True)
    print(f'SSH TCP/22 reachable: {ssh_ok}', flush=True)


if __name__ == '__main__':
    main()
