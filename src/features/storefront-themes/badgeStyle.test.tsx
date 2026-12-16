import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { badgeLook } from './badgeStyle';
import { Eyebrow, EyebrowBadgeProvider, BadgeChip } from './Eyebrow';

describe('badgeLook', () => {
  it('returns null when the seller set nothing', () => {
    expect(badgeLook(undefined)).toBeNull();
    expect(badgeLook({})).toBeNull();
    expect(badgeLook('x')).toBeNull();
  });

  it('builds a tilted sticker from colours, radius, tilt, border and shadow', () => {
    const look = badgeLook({ bg: '#16A34A', color: '#ffffff', radius: 10, tilt: -3, padX: 16, padY: 8, borderWidth: 2, borderColor: '#000000', shadowY: 4, shadowBlur: 0, icon: '★' });
    expect(look).not.toBeNull();
    const st = look!.style as Record<string, unknown>;
    expect(st.backgroundColor).toBe('#16A34A');
    expect(st.color).toBe('#ffffff');
    expect(st.borderRadius).toBe(10);
    expect(st.transform).toBe('rotate(-3deg)');
    expect(st.padding).toBe('8px 16px');
    expect(st.borderStyle).toBe('solid');
    expect(String(st.boxShadow)).toContain('4px');
    expect(look!.icon).toBe('★');
  });

  it('makes a gradient when two colours are set, and clamps out-of-range numbers', () => {
    const look = badgeLook({ bg: '#7C3AED', bgTo: '#EC4899', bgAngle: 120, tilt: 999, radius: 5000 });
    const st = look!.style as Record<string, unknown>;
    expect(String(st.backgroundImage)).toContain('linear-gradient(120deg');
    expect(st.transform).toBe('rotate(180deg)');
    expect(st.borderRadius).toBe(999);
  });

  it('ignores bad colours and unknown enum values', () => {
    expect(badgeLook({ bg: 'green', borderStyle: 'zigzag' })).toBeNull();
  });

  it('text options alone give text classes but no pill', () => {
    const look = badgeLook({ textSize: 20, fontWeight: 800 });
    expect(look!.className).toContain('ts-b');
    expect((look!.style as Record<string, unknown>).display).toBeUndefined();
  });
});

describe('Eyebrow', () => {
  it('is the theme\'s own plain element when no badge look is set', () => {
    const { container } = render(<Eyebrow className="x" style={{ color: 'red' }}>New season</Eyebrow>);
    const p = container.querySelector('p')!;
    expect(p.className).toBe('x');
    expect(p.textContent).toBe('New season');
    expect(p.querySelector('span')).toBeNull();
  });

  it('draws a badge inside when the section has a label look', () => {
    const { container } = render(
      <EyebrowBadgeProvider value={{ bg: '#F97316', color: '#ffffff', tilt: 3, icon: '🔥', align: 'center' }}>
        <Eyebrow className="x">Reseller bundles</Eyebrow>
      </EyebrowBadgeProvider>,
    );
    const p = container.querySelector('p')!;
    expect(p.style.textAlign).toBe('center');
    const badge = p.querySelector('span')!;
    expect(badge.style.transform).toBe('rotate(3deg)');
    expect(badge.textContent).toContain('Reseller bundles');
    expect(badge.textContent).toContain('🔥');
  });

  it('supports span and small tags', () => {
    const { container } = render(<><Eyebrow as="span">a</Eyebrow><Eyebrow as="small">b</Eyebrow></>);
    expect(container.querySelector('span')?.textContent).toBe('a');
    expect(container.querySelector('small')?.textContent).toBe('b');
  });
});

describe('BadgeChip', () => {
  it('uses the section colours until the seller sets their own', () => {
    render(<BadgeChip text="Just dropped" badge={undefined} ink="#111111" bg="#ffffff" />);
    const el = screen.getByText('Just dropped').parentElement!;
    expect(el.style.backgroundColor).toBe('rgb(17, 17, 17)');
  });
  it('seller look wins', () => {
    render(<BadgeChip text="Hot" badge={{ bg: '#FACC15', color: '#111111', radius: 2 }} ink="#111111" bg="#ffffff" />);
    const el = screen.getByText('Hot').parentElement!;
    expect(el.style.backgroundColor).toBe('rgb(250, 204, 21)');
    expect(el.style.borderRadius).toBe('2px');
  });
});
