import { useState } from 'react';
import { Modal } from '@/components/comman/ui/Modal';
import { Button } from '@/components/comman/ui/Button';

/** Asks only for a name: the category (or subcategory) is created at once and picked in the grid cell. */
export function NewCategoryModal({
  kind, parentName, onClose, onCreate,
}: {
  kind: 'category' | 'subcategory';
  /** For a subcategory: the category it will sit in. */
  parentName?: string;
  onClose: () => void;
  /** Resolves true when it was created (the modal then closes). */
  onCreate: (name: string) => Promise<boolean>;
}) {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    const n = name.trim();
    if (!n) { setError('Please type a name.'); return; }
    setError('');
    setSaving(true);
    const ok = await onCreate(n);
    setSaving(false);
    if (ok) onClose(); else setError('Could not create it. Check the name and try again.');
  };

  return (
    <Modal
      title={kind === 'category' ? 'New category' : 'New subcategory'}
      width={420}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => { void submit(); }} loading={saving}>Create</Button>
        </>
      }
    >
      <form className="flex flex-col gap-2" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <label htmlFor="bulk-new-category" className="text-[12px] font-medium text-charcoal">
          {kind === 'category' ? 'Category name' : `Subcategory name (inside ${parentName ?? 'the chosen category'})`}
        </label>
        <input
          id="bulk-new-category"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder={kind === 'category' ? 'e.g. Shoes' : 'e.g. Sneakers'}
          maxLength={80}
          className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white focus:border-brand-orange"
        />
        {error && <p role="alert" className="text-[12px] text-error">{error}</p>}
      </form>
    </Modal>
  );
}
