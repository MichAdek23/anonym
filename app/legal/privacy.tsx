import { LegalPage } from '@/components/LegalPage';
import page from '@/content/legal/privacy.json';

export default function PrivacyPolicyScreen() {
  return <LegalPage path="/legal/privacy" page={page} />;
}
