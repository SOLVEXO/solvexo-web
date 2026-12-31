import type { PosOrderType, PosStage } from '@/api/services/posStore';

const FLOW: Record<PosOrderType, PosStage[]> = {
  pickup: ['new', 'preparing', 'ready', 'handed_over'],
  local_delivery: ['new', 'preparing', 'ready', 'out_for_delivery', 'delivered'],
  ship: ['new', 'preparing', 'ready', 'out_for_delivery', 'delivered'],
};

export const TYPE_LABEL: Record<PosOrderType, string> = { pickup: 'Pickup', local_delivery: 'Local delivery', ship: 'Courier' };

export function stageLabel(stage: PosStage, type: PosOrderType): string {
  const words: Record<PosStage, string> = {
    new: 'New', preparing: type === 'ship' ? 'Packing' : 'Preparing', ready: type === 'ship' ? 'Ready to ship' : 'Ready', out_for_delivery: type === 'ship' ? 'Shipped' : 'Out for delivery',
    handed_over: 'Handed over', delivered: 'Delivered', cancelled: 'Cancelled',
  };
  return words[stage];
}

/** The stages an order can still move to (forward only; steps may be skipped). */
export function nextStages(type: PosOrderType, current: PosStage): PosStage[] {
  const flow = FLOW[type];
  const at = flow.indexOf(current);
  return current === 'cancelled' || at < 0 ? [] : flow.slice(at + 1);
}

export const canCancel = (stage: PosStage) => !['handed_over', 'delivered', 'cancelled'].includes(stage);
export const handsOver = (stage: PosStage) => stage === 'handed_over' || stage === 'delivered';
