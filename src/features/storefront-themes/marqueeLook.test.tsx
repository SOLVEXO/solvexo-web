import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { marqueeLook } from './marqueeLook';

const html = (n: React.ReactNode) => render(<div>{n}</div>).container.innerHTML;

describe('marqueeLook', () => {
  it('defaults: 40px gap and the theme dot', () => {
    const l = marqueeLook({}, null);
    expect(l.gap).toBe(40);
    expect(l.before({ text: 'x' })).toBeNull();
    expect(html(l.separator('fx-serif', '#999'))).toContain('*');
  });
  it('separator none / own image / own colour and size', () => {
    expect(marqueeLook({ separator: 'none' }, null).separator('c', '#000')).toBeNull();
    expect(marqueeLook({ separator: 'icon' }, null).separator('c', '#000')).toBeNull();
    const img = html(marqueeLook({ separator: 'icon', sepIconUrl: 'https://img.test/s.png', separatorSize: 40 }, null).separator('c', '#000'));
    expect(img).toContain('https://img.test/s.png');
    expect(img).toContain('width="40"');
    const dot = html(marqueeLook({ separatorColor: '#ff0000', separatorSize: 50 }, null).separator('c', '#000'));
    expect(dot).toContain('font-size: 50px');
  });
  it('item icon goes before or after the text, bad numbers fall back', () => {
    const b = { text: 'Hi', iconPath: 'M1 1h4z' };
    expect(marqueeLook({}, null).before(b)).not.toBeNull();
    expect(marqueeLook({}, null).after(b)).toBeNull();
    const after = marqueeLook({ itemIconPosition: 'after', itemIconSize: 30, itemIconColor: '#00ff00' }, null);
    expect(after.before(b)).toBeNull();
    expect(html(after.after(b))).toContain('width="30"');
    expect(marqueeLook({ itemGap: 9999 }, null).gap).toBe(40);
    expect(marqueeLook({ itemGap: 0 }, null).gap).toBe(0);
  });
});
