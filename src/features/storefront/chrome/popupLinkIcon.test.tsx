import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { ChromePopup, type ChromeTheme } from './ChromePopup';

const PATH = 'M12.206.793c.99 0 4.347.276 5.93 3.821z';
const theme: ChromeTheme = { bg: '#fff', fg: '#000', accent: '#f00', accentText: '#fff', radius: '8px' };
afterEach(cleanup);

function renderLinks(links: any[]) {
  return render(<ChromePopup popup={{ placement: 'center', order: ['links'], links } as any} theme={theme} onClose={() => {}} />);
}

describe('ChromePopup link icons', () => {
  it('draws a library icon from its saved path', () => {
    renderLinks([{ label: 'Snap', url: 'https://snapchat.com', icon: 'snapchat', iconPath: PATH, bold: false }]);
    expect(document.querySelector('.cpop-links svg path')?.getAttribute('d')).toBe(PATH);
  });
  it('draws no icon when the link has neither icon nor iconPath', () => {
    renderLinks([{ label: 'Plain', url: '/', icon: '', bold: false }]);
    expect(document.querySelector('.cpop-links svg')).toBeNull();
  });
  it('ignores an unsafe iconPath', () => {
    renderLinks([{ label: 'Bad', url: '/', icon: '', iconPath: 'M0 0"/><script>', bold: false }]);
    expect(document.querySelector('.cpop-links svg')).toBeNull();
  });
});
