import { describe, expect, it } from 'vitest';
import { FLOW_TEMPLATES, blankFlow, flowProblem, moveStep, newStep, stepSummary } from './flowDraft';
import type { FlowInput } from '@/api/services/marketingFlows';

const email = (over: object = {}) => ({ type: 'email' as const, subject: 'Hi', message: 'Body', ...over });
const flow = (steps: FlowInput['steps'], over: Partial<FlowInput> = {}): FlowInput => ({ name: 'F', trigger: 'subscribed', steps, ...over });

describe('flowProblem', () => {
  it('accepts every ready-made template as they are', () => {
    for (const t of FLOW_TEMPLATES) expect(flowProblem(t.build())).toBeNull();
  });

  it('a new blank flow is not ready until the email is filled in', () => {
    expect(flowProblem({ ...blankFlow(), name: 'X' })).toMatch(/subject/);
    expect(flowProblem(blankFlow())).toMatch(/name/);
  });

  it('catches the mistakes the server would refuse', () => {
    expect(flowProblem(flow([]))).toMatch(/at least one step/);
    expect(flowProblem(flow([{ type: 'wait', amount: 1, unit: 'days' }]))).toMatch(/at least one email/);
    expect(flowProblem(flow([email(), { type: 'wait', amount: 1, unit: 'days' }]))).toMatch(/End the flow with an email/);
    expect(flowProblem(flow([{ type: 'wait', amount: 0, unit: 'days' }, email()]))).toMatch(/Step 1/);
    expect(flowProblem(flow([{ type: 'wait', amount: 91, unit: 'days' }, email()]))).toMatch(/90 days/);
    expect(flowProblem(flow([{ type: 'wait', amount: 721, unit: 'hours' }, email()]))).toMatch(/720 hours/);
    expect(flowProblem(flow([email({ message: ' ' })]))).toMatch(/message/);
    expect(flowProblem(flow([newStep('condition'), email()]))).toMatch(/segment/);
    expect(flowProblem(flow(Array.from({ length: 13 }, () => email())))).toMatch(/at most 12/);
  });
});

describe('helpers', () => {
  it('summarises steps', () => {
    expect(stepSummary([email(), { type: 'wait', amount: 1, unit: 'days' }, email()])).toBe('2 emails · 1 wait');
    expect(stepSummary([email()])).toBe('1 email');
  });
  it('moves a step without changing the original list', () => {
    const a = [1, 2, 3];
    expect(moveStep(a, 0, 2)).toEqual([2, 3, 1]);
    expect(moveStep(a, 0, -1)).toBe(a);
    expect(a).toEqual([1, 2, 3]);
  });
});

describe('abandoned cart flow', () => {
  it('has a ready-made template that stops on order, and the switch defaults follow the trigger', async () => {
    const t = FLOW_TEMPLATES.find((x) => x.id === 'cart')!.build();
    expect(t.trigger).toBe('abandoned_cart');
    expect(t.exitOnOrder).toBe(true);
    const { defaultExitOnOrder } = await import('./flowDraft');
    expect(defaultExitOnOrder('abandoned_cart')).toBe(true);
    expect(defaultExitOnOrder('subscribed')).toBe(false);
  });
});
