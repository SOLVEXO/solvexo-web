import { useCallback } from 'react';
import { useUrlTab } from '@/hooks/useUrlTab';
import { Lock, MessageSquareOff } from 'lucide-react';
import type { StaffPermission } from '@/api/services/staff';
import { errorMessage } from '@/api/errorMessage';
import { can } from '@/hooks/auth/useCan';
import { useStoreWorkspace, StorePageHeader } from '@/components/layouts/StoreLayout';
import { EmptyState, TabBar } from '@/components/comman/ui';
import { ErrorLine } from '../wholesale/ErrorLine';
import { useApi } from '../wholesale/wholesaleUtils';
import { CampaignsTab } from './CampaignsTab';
import { ContactsTab } from './ContactsTab';
import { SmsGatewayTab } from './SmsGatewayTab';
import { TemplatesTab } from './TemplatesTab';

type Channel = 'whatsapp' | 'sms';
const CHANNELS = [{ id: 'whatsapp', label: 'WhatsApp' }, { id: 'sms', label: 'SMS' }];
const WA_TABS = [{ id: 'campaigns', label: 'Campaigns' }, { id: 'contacts', label: 'Contacts' }, { id: 'templates', label: 'Templates' }];
const SMS_TABS = [{ id: 'campaigns', label: 'Campaigns' }, { id: 'contacts', label: 'Contacts' }, { id: 'gateway', label: 'SMS provider' }];

/** WhatsApp and SMS marketing: who agreed, what you send, how it went. Off until the platform enables it. */
export default function MessagingHub() {
  const { storeId } = useStoreWorkspace();
  const allowed = can('marketing.manage' as StaffPermission);
  return (
    <>
      <StorePageHeader title="WhatsApp & SMS" subtitle="Marketing messages to customers who opted in" />
      <div className="flex w-full flex-col gap-4 px-4 pb-8 pt-5 lg:px-7">
        {allowed ? <MessagingBody storeId={storeId} /> : <EmptyState icon={<Lock size={22} />} title="No access" description="Your role cannot manage marketing." />}
      </div>
    </>
  );
}

function MessagingBody({ storeId }: { storeId: string }) {
  const [urlChannel, setChannel] = useUrlTab<Channel>('whatsapp', { param: 'channel', allowed: ['whatsapp', 'sms'], clear: ['tab'] });
  const [rawTab, setTab] = useUrlTab('campaigns');
  // One cheap request PER channel tells us which channels the platform has switched on (SMS and WhatsApp are switched separately).
  const waProbe = useApi<unknown>(`/api/messaging/${storeId}/consents?channel=whatsapp&limit=1`);
  const smsProbe = useApi<unknown>(`/api/messaging/${storeId}/consents?channel=sms&limit=1`);
  const off = (e: unknown) => !!e && /not available yet/i.test(errorMessage(e));
  const waOff = off(waProbe.error);
  const smsOff = off(smsProbe.error);
  const channels = CHANNELS.filter((c) => (c.id === 'whatsapp' ? !waOff : !smsOff));
  const channel: Channel = (channels.some((c) => c.id === urlChannel) ? urlChannel : (channels[0]?.id as Channel | undefined)) ?? urlChannel;
  // A tab that does not exist for this channel (e.g. ?channel=sms&tab=templates) falls back to Campaigns.
  const tab = (channel === 'whatsapp' ? WA_TABS : SMS_TABS).some((t) => t.id === rawTab) ? rawTab : 'campaigns';
  const changeChannel = useCallback((id: string) => setChannel(id as Channel), [setChannel]);
  const changeTab = useCallback((id: string) => setTab(id), [setTab]);
  // Another kind of failure (not a platform switch): show it with a retry, but only when the channel in view is the one that failed.
  const activeProbe = channel === 'whatsapp' ? waProbe : smsProbe;
  const message = activeProbe.error && !off(activeProbe.error) ? errorMessage(activeProbe.error) : '';
  const notAvailable = waOff && smsOff;

  return (
    <>
        {notAvailable ? <EmptyState icon={<MessageSquareOff size={22} />} title="Not available yet" description="WhatsApp and SMS campaigns are not switched on for the platform yet. We will let you know when they are." />
          : message ? <ErrorLine message={message} onRetry={activeProbe.reload} />
          : (
            <>
              {channels.length > 1 && <TabBar tabs={channels} active={channel} onChange={changeChannel} />}
              <TabBar tabs={channel === 'whatsapp' ? WA_TABS : SMS_TABS} active={tab} onChange={changeTab} />
              {tab === 'campaigns' && <CampaignsTab key={channel} storeId={storeId} channel={channel} />}
              {tab === 'contacts' && <ContactsTab key={channel} storeId={storeId} channel={channel} />}
              {tab === 'templates' && channel === 'whatsapp' && <TemplatesTab storeId={storeId} />}
              {tab === 'gateway' && channel === 'sms' && <SmsGatewayTab storeId={storeId} />}
            </>
          )}
    </>
  );
}
