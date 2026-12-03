import type { ReactNode } from 'react';
import type { Section, Block, CoreSectionPreviewContext } from '@/api/services/storefrontTypes';
import type { BaseColors } from '../theme.base';

export type GravitySectionRender = (
  section: Section,
  blocks: Block[],
  colors: BaseColors,
  dynamicSourceValues: Record<string, string>,
  previewContext?: CoreSectionPreviewContext,
) => ReactNode;

const registry = new Map<string, GravitySectionRender>();

export function registerGravitySection(type: string, render: GravitySectionRender) {
  registry.set(type, render);
}

export function resolveGravitySection(type: string): GravitySectionRender | undefined {
  return registry.get(type);
}

export function getRegisteredGravitySectionTypes(): string[] {
  return Array.from(registry.keys());
}
