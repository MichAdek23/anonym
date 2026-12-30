import { LegalPage } from '@/components/LegalPage';
import page from '@/content/legal/terms.json';

export default function TermsScreen() {
  return <LegalPage path="/legal/terms" page={page} />;
}
