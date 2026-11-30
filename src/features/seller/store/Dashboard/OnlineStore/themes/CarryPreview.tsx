import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { apiPreviewCarryContent } from '@/api/services/storeTheme';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Shows, before the seller switches theme, what "Bring my store content" will copy and what it will replace. Nothing is written. */
export function CarryPreview({ storeId, targetId, fromId, fromName, toName }: {
  storeId: string; targetId: string; fromId: string; fromName: string; toName: string;
}) {
  const { data, error, loading, retry } = useKeyedLoad(
    () => apiPreviewCarryContent(storeId, targetId, fromId).then(r => r.data),
    `${storeId}:${targetId}:${fromId}`,
  );

  if (loading) return <p className="m-0 mt-3 text-[12px] text-slate" role="status">Checking what will be copied...</p>;
  if (error || !data) {
    return (
      <p role="alert" className="m-0 mt-3 text-[12px] text-slate">
        Could not check what will be copied. <button type="button" onClick={retry} className="bg-transparent border-0 p-0 text-brand-orange font-semibold cursor-pointer">Try again</button>
      </p>
    );
  }
  if (data.sourceIsEmpty) {
    return <p className="m-0 mt-3 text-[12px] leading-relaxed text-slate">{fromName} has no customised content, so {toName} will start with its own defaults.</p>;
  }
  const replaces = data.replacesPages + data.replacesTemplates;
  return (
    <div className="mt-3 text-[12px] leading-relaxed text-slate" role="status">
      <p className="m-0">Will copy {plural(data.pages, 'page')}, {plural(data.templates, 'template')} and {plural(data.sections, 'section')}{data.header || data.footer ? ', plus your header and footer content' : ''}.</p>
      {replaces > 0 && (
        <p className="m-0 mt-1">{plural(replaces, 'page or template')} that {toName} already has its own content for will be replaced. A restorable version is kept.</p>
      )}
    </div>
  );
}
