import type { ComponentType } from 'react';
import type { Section, SectionType, CoreSectionPreviewContext } from '@/api/services/storefrontTypes';
import type { StorefrontColors } from '@/api/services/storeTheme';

export type PreviewAnnouncementBar = ComponentType<Record<string, unknown>>;

export type PreviewBlockSelection = (sectionId: string, blockId: string) => void;

/**
 * The Theme Preview Components contract — closes a real gap found during
 * Theme B's build: `ThemeLivePreview.tsx` (the live preview panel
 * shared by the Customize page and the Header & Footer page) imported
 * Maison's `FashionSectionRenderer`/`FashionFooter`/
 * `theme.config` directly, by name. That means BEFORE this file existed, a
 * store running a second theme would still see an MAISON-
 * rendered preview while editing — the one place a merchant checks "does my
 * change look right" would have silently lied to them the moment a second
 * theme existed. This is the same shape of bug the reusability requirement
 * exists to catch, just in a surface Phase 4/5 didn't touch (those covered
 * Customize/Theme-Settings/Edit-Code's own chrome, not the live-preview
 * panel embedded inside them).
 *
 * Same pattern as `themeManifest.ts`/`themeDevFiles.ts`: each theme
 * registers its own real components once (see `theme-03-fashion/theme.preview.ts`,
 * `theme-03-fashion/theme.preview.ts`), and the ONE preview component (still
 * named/exported as `ThemeLivePreview` — see that file for why the name
 * stayed) resolves the active store's real theme against this registry
 * instead of importing one theme's pieces directly.
 */
export interface ThemePreviewComponents {
  /** Matches this theme's `NEW_THEME_REGISTRY` key. */
  id: string;
  /** The theme's own section renderer — same `{ sections, selectable?,
   *  selectedSectionId?, onSelectSection? }` contract every theme's section
   *  renderer already shares (`FashionSectionRenderer`). */
  SectionRenderer: ComponentType<{
    sections: Section[];
    selectable?: boolean;
    selectedSectionId?: string | null;
    onSelectSection?: (sectionId: string) => void;
    selectedBlockId?: string | null;
    onSelectBlock?: PreviewBlockSelection;
    /** Click-to-type headlines in the preview (editor only). */
    onEditText?: (sectionId: string, blockId: string | null, key: string, value: string) => void;
    /** Phase 5 — see `CoreSectionPreviewContext`'s own doc comment
     *  (`api/services/storefrontTypes.ts`). */
    previewContext?: CoreSectionPreviewContext;
    /** Phase 9 — Dynamic Sources; see `ThemeLivePreview.tsx`'s own doc
     *  comment. Already accepted by every theme's real `SectionRenderer`
     *  (`fashionSectionRenderer.tsx`/`fashionSectionRenderer.tsx`) — this
     *  interface just hadn't caught up. */
    dynamicSourceValues?: Record<string, string>;
  }>;
  /** The theme's own announcement bar (same props as the live layout passes). Without it the preview falls back to the generic bar, which looks different from the live store. */
  AnnouncementBar?: PreviewAnnouncementBar;
  Navbar: ComponentType;
  Footer: ComponentType;
  /** The class the theme's real layout puts on its root element (`fx-root`, `tx-root`...). The editor preview wraps the page in it so the theme's own CSS (typography, section look) applies there too. */
  rootClass?: string;
  /** The theme's own mutable theme singleton (`fashionTheme`/`fashionTheme`) —
   *  only the two fields the preview wrapper itself needs to style around
   *  the embedded chrome are typed here; each theme's real object has more
   *  fields than this, which is fine, this is a structural (not exact)
   *  match. */
  theme: { colors: { bg: string; bgAlt: string; ink: string; border: string }; fonts: { body: string } };
  /** The theme's own `applyMerchantThemeOverrides` — mutates `theme` above
   *  in place from a real, published-or-draft `StorefrontColors` subset,
   *  exactly like the real storefront layout calls it before rendering. */
  applyMerchantThemeOverrides: (colors: Partial<StorefrontColors> | null | undefined) => void;
  /**
   * Every section `type` this theme's own `SectionRenderer` actually has a
   * render function registered for (`Array.from(registry.keys())` inside
   * `fashionSectionRenderer.tsx`/`fashionSectionRenderer.tsx`) — closes a real
   * gap found the same day this was written: `AddSectionModal` listed EVERY
   * type in the shared, theme-agnostic `SECTION_META` catalogue (Hero, Video,
   * Drop Countdown, …) with no regard for which theme was actually active.
   * A another theme store could "successfully" add a Video or Drop Countdown section
   * — types another theme's own renderer has never registered — and it would render
   * as nothing at all, silently, both in the live preview and on the real
   * published storefront, with no error anywhere. `AddSectionModal` now
   * filters its picker against this list (see that file), so a merchant is
   * only ever offered section types their theme can actually render.
   * Optional so a theme that hasn't registered this yet degrades to "show
   * every catalogue type" rather than hiding all of them. */
  supportedSectionTypes?: SectionType[];
}

export const THEME_PREVIEW_COMPONENTS: Record<string, ThemePreviewComponents> = {};

export function registerThemePreviewComponents(components: ThemePreviewComponents) {
  THEME_PREVIEW_COMPONENTS[components.id] = components;
}

export function getThemePreviewComponents(themeDefinitionId: string | null | undefined, fallbackId: string): ThemePreviewComponents {
  return (themeDefinitionId && THEME_PREVIEW_COMPONENTS[themeDefinitionId]) || THEME_PREVIEW_COMPONENTS[fallbackId];
}
