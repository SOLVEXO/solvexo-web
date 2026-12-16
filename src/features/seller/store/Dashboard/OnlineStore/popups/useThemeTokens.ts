import { useEffect, useState } from 'react';
import { apiGetPublicStoreTheme } from '@/api/services/storeTheme';
import { resolveStorefrontCfg } from '@/features/storefront/StorefrontContext';
import type { ThemeTokens } from '@/features/storefront/campaigns/campaignTypes';

const FALLBACK: ThemeTokens = { primary: '#D97757', bg: '#FFFFFF', text: '#1F2937', accent: '#F3C969', font: 'inherit', buttonRadius: '10px', imageRadius: '12px' };

/** The store's own colours / font / button shape, so the editor previews a popup exactly as the store will draw it. */
export function useThemeTokens(storeId: string): ThemeTokens {
  const [tokens, setTokens] = useState<ThemeTokens>(FALLBACK);
  useEffect(() => {
    let alive = true;
    apiGetPublicStoreTheme(storeId).then(r => {
      if (!alive) return;
      const cfg = resolveStorefrontCfg(r.data ?? null);
      setTokens({ primary: cfg.primaryColor, bg: cfg.bgColor, text: cfg.textColor, accent: cfg.accentColor, font: cfg.font, buttonRadius: cfg.buttonRadiusPx, imageRadius: cfg.imageRadiusPx });
    }).catch(() => { /* the default look is fine for a preview */ });
    return () => { alive = false; };
  }, [storeId]);
  return tokens;
}
