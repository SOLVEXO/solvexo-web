import { registerThemeDemoPreview } from '../themeDemoPreview';
import { FRESHCART_DEMO_STORE, FRESHCART_DEMO_SECTIONS } from './demo/freshcartDemoData';
import { FreshcartDemoChrome, FreshcartDemoRenderer } from './demo/FreshcartDemoStore';
import { freshcartTheme } from './theme.config';
import './freshcart.css';
import './freshcart-base.css';
import './freshcart-signature.css';

registerThemeDemoPreview({
  id: 'theme-06-freshcart',
  name: 'Freshcart',
  demoStore: FRESHCART_DEMO_STORE,
  demoSections: FRESHCART_DEMO_SECTIONS,
  SectionRenderer: FreshcartDemoRenderer,
  Chrome: FreshcartDemoChrome,
  theme: freshcartTheme,
});
