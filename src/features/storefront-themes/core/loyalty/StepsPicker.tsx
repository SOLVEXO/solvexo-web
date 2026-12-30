import { ts } from '@/utils/tStatic';
import type { Reward } from '@/api/services/loyalty';

/** For "choose your amount" rewards: how many steps of points to spend. */
export function StepsPicker({ reward, points, value, onChange }: { reward: Reward; points: number; value: number; onChange: (steps: number) => void }) {
  const max = Math.min(1000, Math.floor(points / reward.pointsCost));
  if (max < 2) return null;
  return (
    <label className="flex items-center gap-2 text-[13px]">
      {ts('pg.points_to_use', 'Points to use')}
      <select className="rounded-lg bg-transparent px-2 py-1" style={{ border: '1px solid currentColor', color: 'inherit' }} value={Math.min(value, max)} onChange={e => onChange(Number(e.target.value))}>
        {Array.from({ length: max }, (_, i) => i + 1).map(n => <option key={n} value={n}>{(n * reward.pointsCost).toLocaleString()}</option>)}
      </select>
    </label>
  );
}
