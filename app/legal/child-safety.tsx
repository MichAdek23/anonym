import { LegalPage } from '@/components/LegalPage';
import page from '@/content/legal/child-safety.json';

export default function ChildSafetyScreen() {
  return <LegalPage path="/legal/child-safety" page={page} />;
}
