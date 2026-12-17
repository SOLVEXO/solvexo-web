import { describe, it, expect, vi } from 'vitest';
import { sendToPriceChoice } from './payWhatYouWant';

function eventInsideLink() {
  const link = document.createElement('a');
  const button = document.createElement('button');
  link.appendChild(button);
  const click = vi.spyOn(link, 'click');
  return { e: { currentTarget: button }, click };
}

describe('sendToPriceChoice', () => {
  it('follows the card link for a pay-what-you-want digital product', () => {
    const { e, click } = eventInsideLink();
    expect(sendToPriceChoice(e, { type: 'digital', payWhatYouWant: { enabled: true } })).toBe(true);
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('does nothing for a normal product', () => {
    const { e, click } = eventInsideLink();
    expect(sendToPriceChoice(e, { type: 'digital', payWhatYouWant: { enabled: false } })).toBe(false);
    expect(sendToPriceChoice(e, { type: 'physical' })).toBe(false);
    expect(click).not.toHaveBeenCalled();
  });

  it('falls back to the normal quick add when the button has no link around it', () => {
    const e = { currentTarget: document.createElement('button') };
    expect(sendToPriceChoice(e, { type: 'digital', payWhatYouWant: { enabled: true } })).toBe(false);
  });
});
