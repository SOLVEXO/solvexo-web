import client from '../client';
import { ENDPOINTS } from '../endpoints';

interface ApiResponse<T> { success: boolean; message?: string; data: T }

export type FlowTrigger = 'subscribed' | 'first_order' | 'order_placed' | 'abandoned_cart';
export type FlowStatus = 'draft' | 'active' | 'paused';

export type FlowStep =
  | { id?: string; type: 'wait'; amount: number; unit: 'hours' | 'days' }
  | { id?: string; type: 'email'; subject: string; message: string; discountCode?: string | null; ctaLabel?: string }
  | { id?: string; type: 'condition'; segmentId: string; mode: 'in' | 'not_in' };

export interface MarketingFlow {
  id: string;
  name: string;
  status: FlowStatus;
  trigger: FlowTrigger;
  steps: FlowStep[];
  /** Leave the flow once the person orders from this store. */
  exitOnOrder?: boolean;
  activatedAt: string | null;
  /** Emails sent by this flow so far. */
  sent: number;
  people: { active: number; completed: number; exited: number };
  createdAt?: string;
  updatedAt?: string;
}

export interface FlowInput { name: string; trigger: FlowTrigger; steps: FlowStep[]; exitOnOrder?: boolean }

export const apiListFlows = (storeId: string) =>
  client.get<never, ApiResponse<MarketingFlow[]>>(ENDPOINTS.MARKETING_FLOWS.LIST(storeId));

export const apiCreateFlow = (storeId: string, body: FlowInput) =>
  client.post<never, ApiResponse<MarketingFlow>>(ENDPOINTS.MARKETING_FLOWS.LIST(storeId), body);

export const apiUpdateFlow = (storeId: string, id: string, body: FlowInput) =>
  client.put<never, ApiResponse<MarketingFlow>>(ENDPOINTS.MARKETING_FLOWS.ONE(storeId, id), body);

export const apiSetFlowStatus = (storeId: string, id: string, status: 'active' | 'paused') =>
  client.post<never, ApiResponse<MarketingFlow>>(ENDPOINTS.MARKETING_FLOWS.STATUS(storeId, id), { status });

export const apiDeleteFlow = (storeId: string, id: string) =>
  client.delete<never, ApiResponse<null>>(ENDPOINTS.MARKETING_FLOWS.ONE(storeId, id));

export const apiSendFlowTest = (storeId: string, id: string, stepId: string, email?: string) =>
  client.post<never, ApiResponse<null>>(ENDPOINTS.MARKETING_FLOWS.TEST(storeId, id), email ? { stepId, email } : { stepId });
