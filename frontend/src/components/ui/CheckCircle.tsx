import { Check } from 'lucide-react';

export function CheckCircle({ tone = 'lime', checked = true, size = 36 }: { tone?: string; checked?: boolean; size?: number }) {
  return (
    <span
      className={`check-circle ${checked ? `tone-${tone}` : 'empty'}`}
      style={{ width: size, height: size }}
      aria-label={checked ? 'Verificado' : 'Pendente'}
    >
      {checked && <Check size={Math.round(size * 0.5)} strokeWidth={2.5} />}
    </span>
  );
}
