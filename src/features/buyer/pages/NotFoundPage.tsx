import { useNavigate } from 'react-router-dom';
import { StatusScreen } from '@/components/comman/status/StatusScreen';
import { homePath } from '@/components/comman/status/statusLinks';

/** Unknown address on Solvexo itself: a real "not found" page (SeoHead marks it noindex) instead of the home page. */
export function NotFoundPage({ variant = 'full' }: { variant?: 'full' | 'inline' }) {
  const navigate = useNavigate();
  const home = homePath(window.location.pathname);
  return (
    <StatusScreen
      kind="notFound"
      variant={variant}
      primary={{ label: home.label, onClick: () => window.location.assign(home.path) }}
      secondary={{ label: 'Go back', onClick: () => navigate(-1) }}
    />
  );
}
