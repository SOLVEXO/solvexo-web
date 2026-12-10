import { Suspense, useEffect, useState, type ComponentType } from 'react';
import { MemoryRouter } from 'react-router-dom';
import type { CoreSectionPreviewContext } from '@/api/services/storefrontTypes';
import { EditorPreviewCtx, useEditorPreview } from './editorPreview';
import { FormPagePreview } from './FormPagePreview';

const ROUTE_KEY: Record<string, string> = {
  checkout: 'checkout', cart: 'cart', login: 'login', register: 'register', forgotPassword: 'forgotPassword', resetPassword: 'newPassword', verifyOtp: 'verifyOtp',
  account: 'account', orders: 'orders', orderDetail: 'orderDetail', addresses: 'addresses', wishlist: 'wishlist',
};

/** Editor only: draws the ACTIVE theme's own page (the same component the shopper gets). Not clickable, nothing is sent to the server. */
export function RealPagePreview({ ctx, colors }: { ctx: CoreSectionPreviewContext; colors: Record<string, string> }) {
  const fp = ctx.formPreview;
  const nested = useEditorPreview();
  const [Page, setPage] = useState<ComponentType | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void import('../registry').then(m => {
      const reg = (m as unknown as { NEW_THEME_REGISTRY: Record<string, { pages: Record<string, ComponentType> }> }).NEW_THEME_REGISTRY;
      const impl = fp?.themeId ? reg[fp.themeId] : undefined;
      if (live) setPage(() => impl?.pages?.[ROUTE_KEY[fp?.pageKey ?? ''] ?? ''] ?? null);
    });
    return () => { live = false; };
  }, [fp?.themeId, fp?.pageKey]);
  if (!fp || nested) return null; // the real page draws its own lines and summary
  if (Page === null) return <FormPagePreview part="page" ctx={ctx} colors={colors} />;
  if (!Page) return <div style={{ minHeight: 240 }} />;
  return (
    <div style={{ pointerEvents: 'none' }}>
      <EditorPreviewCtx.Provider value>
        <MemoryRouter><Suspense fallback={<div style={{ minHeight: 240 }} />}><Page /></Suspense></MemoryRouter>
      </EditorPreviewCtx.Provider>
    </div>
  );
}
