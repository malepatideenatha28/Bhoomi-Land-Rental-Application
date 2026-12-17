import { Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface BhoomiLogoProps {
  onClick?: () => void;
  variant?: 'header' | 'hero';
}

export function BhoomiLogo({ onClick, variant = 'header' }: BhoomiLogoProps) {
  const { t } = useTranslation();

  if (variant === 'hero') {
    return (
      <div className="inline-flex items-center justify-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-[#16A34A] border border-white/25 flex items-center justify-center shadow-md shrink-0">
          <Sprout className="w-7 h-7 text-white" strokeWidth={2.2} />
        </div>
        <div className="text-left leading-tight">
          <span className="block text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F59E0B]">
            {t('brand.name')}
          </span>
          <span className="block text-sm font-medium text-white">
            {t('brand.tagline')}
          </span>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 text-left focus-visible:outline-[#16A34A] shrink-0 cursor-pointer"
    >
      <div className="w-10 h-10 rounded-xl bg-[#16A34A] flex items-center justify-center shadow-xs shrink-0">
        <Sprout className="w-6 h-6 text-white" strokeWidth={2.2} />
      </div>

      <div className="leading-tight">
        <span className="block text-lg font-extrabold tracking-tight text-[#F59E0B] whitespace-nowrap">
          {t('brand.name')}
        </span>
        <span className="block text-[11px] font-medium text-[#6B7280] whitespace-nowrap">
          {t('brand.tagline')}
        </span>
      </div>
    </button>
  );
}
