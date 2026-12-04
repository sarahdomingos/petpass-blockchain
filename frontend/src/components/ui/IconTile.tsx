import type { LucideIcon } from 'lucide-react';

type Props = {
  icon: LucideIcon;
  size?: number;
  tone?: 'white' | 'sand' | 'ink' | 'pink' | 'yellow' | 'cyan' | 'lime' | 'pink-soft' | 'yellow-soft' | 'cyan-soft' | 'lime-soft';
  className?: string;
};

/** Ícone dentro de um círculo colorido (padrão visual do PetPass). */
export function IconTile({ icon: Icon, size = 56, tone = 'white', className = '' }: Props) {
  return (
    <span className={`icon-tile tone-${tone} ${className}`} style={{ width: size, height: size }} aria-hidden>
      <Icon size={Math.round(size * 0.46)} strokeWidth={2} />
    </span>
  );
}
