import type { ReactNode } from 'react';
import type { Section, Block, CoreSectionPreviewContext } from '@/api/services/storefrontTypes';
import type { BaseColors } from '../theme.base';

export type FreshcartSectionRender = (
  section: Section,
  blocks: Block[],
  colors: BaseColors,
  dynamicSourceValues: Record<string, string>,
  previewContext?: CoreSectionPreviewContext,
) => ReactNode;

const registry = new Map<string, FreshcartSectionRender>();

export function registerFreshcartSection(type: string, render: FreshcartSectionRender) {
  registry.set(type, render);
}

export function resolveFreshcartSection(type: string): FreshcartSectionRender | undefined {
  return registry.get(type);
}

export function getRegisteredFreshcartSectionTypes(): string[] {
  return Array.from(registry.keys());
}
