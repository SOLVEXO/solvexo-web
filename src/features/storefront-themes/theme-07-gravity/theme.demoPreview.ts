import { registerThemeDemoPreview } from '../themeDemoPreview';
import { GRAVITY_DEMO_STORE, GRAVITY_DEMO_SECTIONS } from './demo/gravityDemoData';
import { GravityDemoChrome, GravityDemoRenderer } from './demo/GravityDemoStore';
import { gravityTheme } from './theme.config';
import './gravity.css';
import './gravity-base.css';
import './gravity-signature.css';

registerThemeDemoPreview({
  id: 'theme-07-gravity',
  name: 'Gravity',
  demoStore: GRAVITY_DEMO_STORE,
  demoSections: GRAVITY_DEMO_SECTIONS,
  SectionRenderer: GravityDemoRenderer,
  Chrome: GravityDemoChrome,
  theme: gravityTheme,
});
