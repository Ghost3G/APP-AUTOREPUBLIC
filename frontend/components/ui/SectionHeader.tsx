'use client';

import { useToast } from '@/components/ui/Toast';

type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export default function SectionHeader({ title, subtitle, actionLabel, onAction }: SectionHeaderProps) {
  const { info } = useToast();

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <p className="text-sm uppercase tracking-[0.35em] text-brand-muted">{subtitle}</p>
        <h2 className="mt-2 text-2xl font-semibold text-brand-heading tracking-tight">{title}</h2>
      </div>
      {actionLabel ? (
        <button
          type="button"
          onClick={onAction || (() => info('Fonctionnalité en cours de développement'))}
          className="inline-flex items-center justify-center rounded-full bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-500"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
