import { useState } from 'react';
import { Badge, Button, Table } from '@/components/comman/ui';
import type { TableColumn } from '@/components/comman/ui/Table';
import { can } from '@/hooks/auth/useCan';
import { useToast } from '@/contexts/ToastContext';
import { posWeb, type PosDevice } from '@/api/services/posWeb';
import { posStore, type PosFleetDevice } from '@/api/services/posStore';
import { Confirm, ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { statusLabel, when } from './posFormat';
import { SectionTitle } from './PosSectionTitle';

type Row = PosDevice & { fleet?: PosFleetDevice };

/** The signed-in tills. With `fleet` (owner) each one also shows its app version, connection and queue, and can be signed out remotely. */
export function PosDevices({ storeId, fleet }: { storeId: string; fleet: boolean }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi(() => posWeb.devices(storeId), `devices:${storeId}`);
  const { data: registers } = useApi(() => posWeb.registers(storeId), `registers:${storeId}`);
  const live = useApi(() => posStore.fleet(storeId), `fleet:${storeId}`, fleet);
  const [revoke, setRevoke] = useState<Row | null>(null);
  const [signOut, setSignOut] = useState<Row | null>(null);
  const manage = can('pos.devices.manage');
  const regName = (id: string) => registers?.find((r) => r._id === id)?.name ?? '-';
  const rows: Row[] = (data ?? []).map((d) => ({ ...d, fleet: live.data?.devices.find((f) => f.id === d._id) }));

  const fleetColumns: TableColumn<Row>[] = !fleet ? [] : [
    { key: 'o', header: 'Connection', render: (d) => (d.fleet ? <Badge color={d.fleet.online ? 'green' : 'gray'}>{d.fleet.online ? 'Online' : 'Offline'}</Badge> : '-') },
    { key: 'v', header: 'App version', render: (d) => (d.fleet?.appVersion ? <span>{d.fleet.appVersion} {d.fleet.outdated && <Badge color="yellow">Outdated</Badge>}</span> : '-') },
    { key: 'q', header: 'Waiting to sync', align: 'right', render: (d) => d.fleet?.queueSize ?? '-' },
    { key: 'e', header: 'Last employee', render: (d) => d.fleet?.lastEmployeeName ?? '-' },
    { key: 'g', header: 'Location', render: (d) => (d.fleet?.location
      ? <a className="text-brand-orange underline" href={`https://www.openstreetmap.org/?mlat=${d.fleet.location.lat}&mlon=${d.fleet.location.lng}#map=13/${d.fleet.location.lat}/${d.fleet.location.lng}`} target="_blank" rel="noreferrer">Map</a>
      : 'Not shared') },
  ];
  const columns: TableColumn<Row>[] = [
    { key: 'n', header: 'Device', render: (d) => <span className="font-semibold">{d.name}</span> },
    { key: 'p', header: 'Type', render: (d) => d.platform ?? '-' },
    { key: 'r', header: 'Register', render: (d) => regName(d.registerId) },
    { key: 'l', header: 'Last seen', render: (d) => (d.lastSeenAt ? when(d.lastSeenAt) : 'Never') },
    ...fleetColumns,
    { key: 's', header: 'Status', render: (d) => <Badge color={d.status === 'active' ? 'green' : 'gray'}>{statusLabel(d.status)}</Badge> },
    { key: 'a', header: 'Actions', render: (d) => (manage && d.status === 'active' ? (
      <div className="flex flex-wrap gap-1.5">
        {fleet && (d.fleet?.logoutPending
          ? <span className="text-[12px] text-slate">Sign-out waiting</span>
          : <Button size="xs" variant="outline" onClick={() => setSignOut(d)}>Remote sign-out</Button>)}
        <Button size="xs" variant="danger" onClick={() => setRevoke(d)}>Block device</Button>
      </div>
    ) : null) },
  ];
  const summary = live.data?.summary;
  return (
    <section>
      <SectionTitle title="Devices" hint="Phones and tablets signed in to the POS app. A new device is signed in from the app itself." />
      {fleet && summary && (
        <p className="m-0 mb-2 text-[13px] text-slate">
          {summary.total} devices, {summary.online} online, {summary.outdated} outdated, {summary.queued} sales waiting to sync
          {live.data?.newestVersion ? `. Newest app: ${live.data.newestVersion}` : ''}
        </p>
      )}
      {fleet && live.error && <div className="mb-2"><ErrorLine message={live.error} onRetry={live.reload} /></div>}
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<Row> columns={columns} data={rows} keyExtractor={(d) => d._id} loading={loading}
          emptyState={{ title: 'No devices yet', description: 'Install the Solvexo POS app and sign in with your account to register a device.' }} />
      )}
      {signOut && <Confirm title={`Sign out ${signOut.name}?`} text="The till signs out the next time it connects. It stays registered and someone can sign in again." confirmLabel="Sign out" danger={false} onClose={() => setSignOut(null)}
        onConfirm={async () => { await posStore.remoteSignOut(storeId, signOut._id); toast.success('The till will sign out on its next check-in'); live.reload(); }} />}
      {revoke && <Confirm title={`Block ${revoke.name}?`} text="The device is cut off at once. Sales it saved while offline stay on it and are not lost, but it cannot sell until it is set up again." confirmLabel="Block device" onClose={() => setRevoke(null)}
        onConfirm={async () => { await posWeb.revokeDevice(storeId, revoke._id); toast.success('Device blocked'); reload(); live.reload(); }} />}
    </section>
  );
}
