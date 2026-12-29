import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SkipToContent } from './SkipToContent';

afterEach(cleanup);

describe('SkipToContent', () => {
  it('moves focus to the page content without changing the address', () => {
    render(<><SkipToContent background="#000" color="#fff" radius="4px" /><a href="/x">menu</a><main id="main-content" tabIndex={-1}>page</main></>);
    const before = window.location.href;
    fireEvent.click(screen.getByText('Skip to content'));
    expect(document.activeElement?.id).toBe('main-content');
    expect(window.location.href).toBe(before);
  });
});
