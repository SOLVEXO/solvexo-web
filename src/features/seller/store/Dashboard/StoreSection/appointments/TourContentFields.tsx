import { Button, Input } from '@/components/comman/ui';
import { MAX_ITINERARY_DAYS, type TourContent } from './tourContent';

const AREA = 'w-full rounded-lg border border-bone bg-white px-3 py-2 text-[13px] text-charcoal outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/10';

/** The plan day by day, and what the price covers. Shown on the booking page for trips, classes and stays. */
export function TourContentFields({ value, onChange }: { value: TourContent; onChange: (v: TourContent) => void }) {
  const setDay = (i: number, p: Partial<TourContent['itinerary'][number]>) => onChange({ ...value, itinerary: value.itinerary.map((d, j) => (j === i ? { ...d, ...p } : d)) });
  return (
    <fieldset className="m-0 flex flex-col gap-3 rounded-lg border border-bone p-3">
      <legend className="px-1 text-[12px] font-medium">Trip details shown to customers (optional)</legend>
      {value.itinerary.map((d, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-lg border border-bone p-3">
          <Input label={`Day ${i + 1} title`} value={d.title} maxLength={80} placeholder="e.g. Islamabad to Hunza" onChange={(e) => setDay(i, { title: e.target.value })} />
          <label className="flex flex-col gap-1 text-[12px] font-medium">What happens
            <textarea className={AREA} rows={3} maxLength={1500} value={d.text} onChange={(e) => setDay(i, { text: e.target.value })} />
          </label>
          <div><Button type="button" size="xs" variant="outline" onClick={() => onChange({ ...value, itinerary: value.itinerary.filter((_, j) => j !== i) })}>Remove day</Button></div>
        </div>
      ))}
      {value.itinerary.length < MAX_ITINERARY_DAYS && <div><Button type="button" size="xs" variant="outline" onClick={() => onChange({ ...value, itinerary: [...value.itinerary, { title: '', text: '' }] })}>Add itinerary day</Button></div>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-[12px] font-medium">Price includes (one item per line)
          <textarea className={AREA} rows={5} value={value.included} placeholder={'Hotel\nBreakfast\nTransport'} onChange={(e) => onChange({ ...value, included: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-[12px] font-medium">Price does not include (one item per line)
          <textarea className={AREA} rows={5} value={value.excluded} placeholder={'Lunch and dinner\nPersonal expenses'} onChange={(e) => onChange({ ...value, excluded: e.target.value })} />
        </label>
      </div>
    </fieldset>
  );
}
