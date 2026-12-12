export type CompatibilityProfile = 'email' | 'slides' | 'web';

export interface CompatibilityFixture {
  id: string;
  path: string;
  profile: CompatibilityProfile;
  expectedTokens: readonly string[];
  textEdit: {
    elementId: string;
    replacement: string;
  };
  richText?: {
    elementId: string;
    selectedText: string;
  };
}

export const compatibilityFixtures: readonly CompatibilityFixture[] = [
  {
    id: 'ai-welcome-email',
    path: 'email/ai-welcome-email.html',
    profile: 'email',
    expectedTokens: ['<!--[if mso]>', '{{first_name}}', '{{cta_url}}'],
    textEdit: { elementId: 'fixture-title', replacement: 'Your next learning chapter is ready' },
    richText: { elementId: 'mixed-copy', selectedText: 'durable skills' }
  },
  {
    id: 'ai-product-deck',
    path: 'slides/ai-product-deck.html',
    profile: 'slides',
    expectedTokens: ['<deck-stage', '{{deck_title}}', '{{module_number}}'],
    textEdit: { elementId: 'fixture-title', replacement: 'Make the complex feel obvious' },
    richText: { elementId: 'mixed-copy', selectedText: 'dense ideas into a sequence' }
  },
  {
    id: 'ai-responsive-report',
    path: 'web/ai-responsive-report.html',
    profile: 'web',
    expectedTokens: ['@media (max-width: 720px)', '{{growth_rate}}', '{{quarter}}'],
    textEdit: { elementId: 'fixture-title', replacement: 'A precise view of product momentum' },
    richText: { elementId: 'mixed-copy', selectedText: 'support volume stayed nearly flat' }
  },
  {
    id: 'ai-rich-snippet',
    path: 'fragments/ai-rich-snippet.html',
    profile: 'web',
    expectedTokens: ['{{release_url}}', '[[owner_name]]', '&lt;%= generated_at %&gt;'],
    textEdit: { elementId: 'fixture-title', replacement: 'Highlights from this week' },
    richText: { elementId: 'mixed-copy', selectedText: 'three improvements' }
  },
  {
    id: 'order-summary',
    path: 'email/order-summary.html',
    profile: 'email',
    expectedTokens: ["colspan='2'", 'rowspan="2"', '{{city}} &nbsp; {{postal_code}}', '<!--[if mso]>'],
    textEdit: { elementId: 'fixture-title', replacement: 'Your order is confirmed' },
    richText: { elementId: 'mixed-copy', selectedText: 'this receipt for your records' }
  },
  {
    id: 'localized-notice',
    path: 'fragments/localized-notice.html',
    profile: 'web',
    expectedTokens: ["lang='fr'", '本日のおすすめ &amp; {{special}}', './menus/été.html?lang=fr&amp;view=week', '<!-- /CMS block -->'],
    textEdit: { elementId: 'fixture-title', replacement: 'Notre café cet été ☀️' },
    richText: { elementId: 'mixed-copy', selectedText: 'le menu de la semaine' }
  },
  {
    id: 'workshop',
    path: 'slides/workshop.html',
    profile: 'slides',
    expectedTokens: ['<!-- facilitator: reveal after discussion -->', '<h1>Start with a question</h1>', '{{summary}}'],
    textEdit: { elementId: 'fixture-title', replacement: 'Find a partner' },
    richText: { elementId: 'mixed-copy', selectedText: 'five minutes to compare' }
  }
];
