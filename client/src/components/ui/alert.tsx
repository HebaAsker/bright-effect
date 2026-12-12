import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '../../lib/cn';

type Tone = 'error' | 'success' | 'info';

const tones: Record<Tone, { wrapper: string; icon: ReactNode }> = {
  error: {
    wrapper: 'border-red-200 bg-red-50 text-red-800',
    icon: <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />,
  },
  success: {
    wrapper: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    icon: <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0" />,
  },
  info: {
    wrapper: 'border-sky-200 bg-sky-50 text-sky-800',
    icon: <Info aria-hidden className="mt-0.5 size-4 shrink-0" />,
  },
};

export function Alert({
  tone = 'error',
  title,
  children,
  className,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex gap-2 rounded-md border px-3 py-2.5 text-sm', tones[tone].wrapper, className)}
    >
      {tones[tone].icon}
      <div className="min-w-0">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <div className={cn(title && 'mt-1', 'break-words')}>{children}</div> : null}
      </div>
    </div>
  );
}
