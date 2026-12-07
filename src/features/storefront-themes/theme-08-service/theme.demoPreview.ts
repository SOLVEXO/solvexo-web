import { registerThemeDemoPreview } from '../themeDemoPreview';
import { SVC_DEMO_STORE, SVC_DEMO_SECTIONS } from './demo/svcDemoData';
import { SvcDemoChrome, SvcDemoRenderer } from './demo/SvcDemoStore';
import { svcTheme } from './theme.config';
import './svc.css';

registerThemeDemoPreview({
  id: 'theme-08-service',
  name: 'Service',
  demoStore: SVC_DEMO_STORE,
  demoSections: SVC_DEMO_SECTIONS,
  SectionRenderer: SvcDemoRenderer,
  Chrome: SvcDemoChrome,
  theme: svcTheme,
});
