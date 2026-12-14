import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { useState } from 'react';
import { SchemaForm } from './SchemaForm';
import { SECTION_META_BY_TYPE, BLOCK_SCHEMAS } from './sectionRegistry';

// The brand icon list loads the `simple-icons` package; these tests never search it.
vi.mock('./brandIcons', () => ({ loadBrandIcons: () => Promise.resolve([]), searchBrandIcons: () => [], MAX_SHOWN: 40 }));

afterEach(cleanup);

function Form({ schema, initial, spy }: { schema: any; initial: Record<string, any>; spy?: (s: Record<string, any>) => void }) {
  const [s, setS] = useState(initial);
  return <SchemaForm schema={schema} settings={s} storeId="s1" onChange={n => { setS(n); spy?.(n); }} />;
}

describe('Marquee editor fields', () => {
  const section = SECTION_META_BY_TYPE.marquee.settingsSchema;

  it('section form: separator picker appears only for "My own icon or image"', () => {
    const { rerender } = render(<Form schema={section} initial={{ separator: 'dot' }} />);
    expect(screen.queryByText('Separator icon or image')).toBeNull();
    expect(screen.getByText('Separator size (px)')).toBeTruthy();
    rerender(<Form schema={section} initial={{ separator: 'icon' }} />);
  });

  it('separator "icon" shows the picker, "none" hides size and colour', () => {
    render(<Form schema={section} initial={{ separator: 'icon' }} />);
    expect(screen.getByText('Separator icon or image')).toBeTruthy();
    expect(screen.getByText('Or upload your own icon')).toBeTruthy();
    cleanup();
    render(<Form schema={section} initial={{ separator: 'none' }} />);
    expect(screen.queryByText('Separator size (px)')).toBeNull();
    expect(screen.queryByText('Separator colour')).toBeNull();
  });

  it('message block: text is optional and an icon picker is offered', () => {
    const block = BLOCK_SCHEMAS.marquee_item;
    expect(block.find(f => f.key === 'text')?.required).toBeFalsy();
    render(<Form schema={block} initial={{ text: '' }} />);
    expect(screen.getByText('Icon or image (optional)')).toBeTruthy();
    expect(screen.getByText('Or upload your own icon')).toBeTruthy();
  });
});
