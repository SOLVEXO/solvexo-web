import type { ReactNode } from 'react';
import type { Section, Block, CoreSectionPreviewContext } from '@/api/services/storefrontTypes';
import type { BaseColors } from '../theme.base';

/** (section, visible blocks, resolved palette, dynamic-source values, editor-preview context) -> markup */
export type SvcSectionRender = (
  section: Section, blocks: Block[], colors: BaseColors, dynamicSourceValues: Record<string, string>, previewContext?: CoreSectionPreviewContext,
) => ReactNode;

const registry = new Map<string, SvcSectionRender>();

export function registerSvcSection(type: string, render: SvcSectionRender) {
  registry.set(type, render);
}

export function resolveSvcSection(type: string): SvcSectionRender | undefined {
  return registry.get(type);
}

export function getRegisteredSvcSectionTypes(): string[] {
  return Array.from(registry.keys());
}
