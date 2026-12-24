import { useState, type ReactNode } from 'react';
import { Upload, Download, Package, FileDown } from 'lucide-react';
import { Modal } from '@/components/comman/ui';
import { BulkImportDialog } from '@/components/comman/bulk-import/BulkImportDialog';

type Kind = 'physical' | 'digital';

const BTN =
  'flex items-center gap-1.5 bg-white text-graphite border border-bone rounded-[9px] px-2.5 sm:px-4 py-[9px] text-[13px] font-medium cursor-pointer transition-colors duration-150 hover:bg-cream disabled:opacity-60 disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50';

function KindCard({ icon, title, text, onClick, disabled }: { icon: ReactNode; title: string; text: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-start gap-3 rounded-[12px] border border-bone bg-white p-4 text-left transition-colors hover:border-brand-orange hover:bg-cream disabled:opacity-60 disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50"
    >
      <span className="mt-0.5 text-brand-orange">{icon}</span>
      <span className="flex flex-col gap-0.5">
        <span className="text-[14px] font-semibold text-charcoal">{title}</span>
        <span className="text-[12.5px] leading-snug text-ash">{text}</span>
      </span>
    </button>
  );
}

const PHYSICAL_NOTES = [
  'Single CSV (Shopify format): group rows by Handle. First row = product data, all rows = variants with Option1-6 Name/Value.',
  'Up to 5000 rows and 10 MB per file; files above 500 rows are imported in the background. Export gives you your products in this same format, so you can edit the file and import it again.',
  'SKU is the key: a row whose SKU already exists updates that variant (blank cells are left unchanged; stock is never changed here). Barcode, Cost per item, SEO Title / Description and Image Alt Text are optional columns.',
  'Category must match one of your store categories. Status is active or draft.',
  "To change stock use Inventory > Import. Option names in a row must match the product's existing option names (case-insensitive).",
];

const DIGITAL_NOTES = [
  'For files, ebooks, templates, license-key and pay-what-you-want products. One row = one product. Up to 100 rows per file.',
  'File URL: public https link(s) to the file(s). Each is downloaded now and stored privately (max 100 MB; larger files: use the product form). Access Links: Drive / Notion / Zoom links, optional Label|https://link.',
  'Export (Digital) gives you your digital products in this same format. File links stay empty because files are private; a product that already exists is updated, its files are never touched. A product with the same name already in your store is updated from the non-blank cells, so you can upload the same file again safely. Game keys / voucher codes: use Import keys in Digital > Licenses. Courses: Digital > Courses > Import.',
];

/** One "Import" button. A small chooser asks Physical or Digital, then the normal import dialog opens. */
export function ProductImportButton({ storeId, onImported }: { storeId: string; onImported: () => void }) {
  const [choosing, setChoosing] = useState(false);
  const [kind, setKind] = useState<Kind | null>(null);
  const basePath = `/api/products/store-products/${storeId}`;

  return (
    <>
      <button type="button" onClick={() => setChoosing(true)} className={BTN}>
        <Upload size={14} />
        <span className="hidden sm:inline">Import</span>
      </button>

      {choosing && (
        <Modal title="Import products" onClose={() => setChoosing(false)} width={460}>
          <div className="flex flex-col gap-3">
            <p className="text-[13px] text-ash">What do you want to import?</p>
            <KindCard
              icon={<Package size={18} />}
              title="Physical products"
              text="Products you ship, with variants, SKU, price and photos. CSV or Excel template."
              onClick={() => { setChoosing(false); setKind('physical'); }}
            />
            <KindCard
              icon={<FileDown size={18} />}
              title="Digital products"
              text="Files, ebooks, templates, license keys and pay-what-you-want. One row per product."
              onClick={() => { setChoosing(false); setKind('digital'); }}
            />
          </div>
        </Modal>
      )}

      {kind === 'physical' && (
        <BulkImportDialog
          entityLabel="products"
          title="Import physical products"
          basePath={basePath}
          allowSimpleTemplate
          maxMb={10}
          backgroundFromRows={500}
          onImported={onImported}
          notes={PHYSICAL_NOTES}
          onClose={() => setKind(null)}
        />
      )}
      {kind === 'digital' && (
        <BulkImportDialog
          entityLabel="digital products"
          title="Import digital products"
          basePath={basePath}
          templatePath="digital-import-template"
          importPath="digital-import"
          allowXlsx
          xlsxTemplatePath="digital-import-template-xlsx"
          onImported={onImported}
          notes={DIGITAL_NOTES}
          onClose={() => setKind(null)}
        />
      )}
    </>
  );
}

/** One "Export" button. A small chooser asks Physical or Digital, then the CSV downloads. */
export function ProductExportButton({ exporting, onExport }: { exporting: boolean; onExport: (kind: Kind) => void }) {
  const [open, setOpen] = useState(false);
  const pick = (k: Kind) => { setOpen(false); onExport(k); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} disabled={exporting} className={BTN}>
        <Download size={14} />
        <span className="hidden sm:inline">{exporting ? 'Exporting…' : 'Export'}</span>
      </button>
      {open && (
        <Modal title="Export products" onClose={() => setOpen(false)} width={460}>
          <div className="flex flex-col gap-3">
            <p className="text-[13px] text-ash">What do you want to export? The CSV uses the same columns as Import, so you can edit it and import it again.</p>
            <KindCard
              icon={<Package size={18} />}
              title="Physical products"
              text="One row per variant, with SKU, price, options and photos."
              onClick={() => pick('physical')}
              disabled={exporting}
            />
            <KindCard
              icon={<FileDown size={18} />}
              title="Digital products"
              text="One row per product. File links stay empty because files are private."
              onClick={() => pick('digital')}
              disabled={exporting}
            />
          </div>
        </Modal>
      )}
    </>
  );
}
