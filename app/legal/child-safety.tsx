import { LegalPage, LegalSection } from '@/components/LegalPage';
import { useSEO } from '@/lib/useSEO';

const SECTIONS: LegalSection[] = [
  {
    title: 'Our rule',
    text: [
      'Manonym does not allow child sexual abuse and exploitation (CSAE) in any form. This applies to every room, personal link, message, photo, video and sticker.',
      'Manonym is only for adults aged 18 and over.',
    ],
  },
  {
    title: 'What is not allowed',
    text: [
      '• Child sexual abuse material (CSAM), real, drawn or made with AI',
      '• Asking for, selling, sharing or linking to such material',
      '• Grooming, or any sexual conversation with or about a child',
      '• Threatening or blackmailing a child with images or information',
      '• Trafficking a child, or arranging to meet one for abuse',
      '• Anything that presents the sexual abuse of children as normal or acceptable',
    ],
  },
  {
    title: 'How to report it in the app',
    text: [
      '• Hold the message and tap “Report”',
      '• Choose “Harm to a child”',
      '• Tap “Report and block” to stop seeing that person as well',
      'We get the message’s text, your reason and the room’s ID. We do not learn who reported it. Do not save, copy or share the material yourself.',
      'If a child is in danger now, contact your local police or emergency number first.',
    ],
  },
  {
    title: 'What we do',
    text: [
      '• We review reports about harm to a child before any others',
      '• We remove rooms that break this rule, which closes them for everyone',
      '• When we confirm CSAM, we report it to the National Center for Missing & Exploited Children (NCMEC) or the authority responsible in the region',
      '• We follow child safety laws and work with law enforcement when the law requires it',
    ],
  },
  {
    title: 'What we can and cannot see',
    text: [
      'Chats are end-to-end encrypted and people have no accounts, so we cannot search conversations or look up who someone is. That makes reports important: they are how we find out.',
    ],
  },
];

export default function ChildSafetyScreen() {
  useSEO({
    title: 'Child Safety Standards',
    description:
      'How Manonym prohibits child sexual abuse and exploitation, how to report it in the app, and what we do about it.',
    path: '/legal/child-safety',
    ogType: 'article',
    keywords: 'manonym child safety, CSAE policy, report child abuse',
  });
  return (
    <LegalPage
      title="Manonym Child Safety Standards"
      updated="December 30, 2026"
      sections={SECTIONS}
    />
  );
}
