import React from 'react';
import { EcosystemBrand, getBrandById, getBrandForTabId } from '../data/ecosystemBrands';
import { BRAND_SVG_PATHS } from '../data/brandSvgPaths';

interface BrandMarkProps {
  brand?: EcosystemBrand;
  brandId?: string;
  tabId?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', { box: string; svg: string; text: string }> = {
  xs: { box: 'h-6 min-w-[24px] px-1.5 rounded-md', svg: 'w-3.5 h-3.5', text: 'text-[9px]' },
  sm: { box: 'h-7 min-w-[28px] px-2 rounded-lg', svg: 'w-4 h-4', text: 'text-[10px]' },
  md: { box: 'h-9 min-w-[36px] px-2.5 rounded-lg', svg: 'w-5 h-5', text: 'text-[11px]' },
  lg: { box: 'h-11 min-w-[44px] px-3 rounded-xl', svg: 'w-6 h-6', text: 'text-xs' },
};

function getReadableSvgColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#E2E8F0';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (luminance < 0.28) {
    return '#E2E8F0';
  }
  return `#${clean}`;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  brand: explicitBrand,
  brandId,
  tabId,
  size = 'sm',
  className = '',
}) => {
  const brand =
    explicitBrand ||
    (brandId ? getBrandById(brandId) : tabId ? getBrandForTabId(tabId) : getBrandById('kronos-sovereign'));

  const dims = SIZE_CLASSES[size];
  const primaryDisplay = getReadableSvgColor(brand.primaryHex);
  const svgPath = brand.simpleIconKey ? BRAND_SVG_PATHS[brand.simpleIconKey] : undefined;

  // Restricted government seals, FedNow, CDR, Citi & QuickBooks compatibility marks render as compliance-safe typographic wordmarks
  if (brand.plainTextOnly) {
    return (
      <span
        className={`inline-flex items-center justify-center font-mono font-bold tracking-tight border shrink-0 select-none ${dims.box} ${dims.text} ${className}`}
        style={{
          color: primaryDisplay,
          backgroundColor: `${brand.primaryHex}22`,
          borderColor: `${brand.accentHex || brand.primaryHex}55`,
        }}
        title={`${brand.name} — Compliance Plain-Text Representation (${brand.usageNotes})`}
      >
        {brand.shortMark}
      </span>
    );
  }

  // Unrestricted official SVG vector path
  if (svgPath) {
    return (
      <span
        className={`inline-flex items-center justify-center border shrink-0 ${dims.box} ${className}`}
        style={{
          backgroundColor: `${brand.primaryHex}1A`,
          borderColor: `${brand.primaryHex}4D`,
        }}
        title={`${brand.name}${brand.rebrandFrom ? ` (formerly ${brand.rebrandFrom})` : ''}`}
      >
        <svg
          role="img"
          viewBox="0 0 24 24"
          aria-label={brand.name}
          className={dims.svg}
          fill={primaryDisplay}
        >
          <path d={svgPath} />
        </svg>
      </span>
    );
  }

  // Crisp geometric monogram / wordmark for companies without an SVG path (Plaid, AWS, Azure, Modern Treasury, Marqeta, Alpaca, OpenAI, Salesforce, Monday, etc.)
  const isTwoTone = Boolean(brand.accentHex);
  return (
    <span
      className={`inline-flex items-center justify-center gap-1 font-mono font-bold tracking-tight border shrink-0 select-none ${dims.box} ${dims.text} ${className}`}
      style={{
        color: primaryDisplay,
        backgroundColor: `${brand.primaryHex}1E`,
        borderColor: `${brand.primaryHex}55`,
      }}
      title={`${brand.name}${brand.rebrandFrom ? ` (formerly ${brand.rebrandFrom})` : ''}`}
    >
      {isTwoTone && (
        <span
          aria-hidden="true"
          className="w-1.5 h-1.5 rounded-sm shrink-0"
          style={{ backgroundColor: brand.accentHex }}
        />
      )}
      <span>{brand.shortMark}</span>
    </span>
  );
};

export default BrandMark;
