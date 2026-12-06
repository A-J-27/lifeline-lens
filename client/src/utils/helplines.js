export const HELPLINES_BY_CATEGORY = {
  health: {
    expertRole: 'Doctor / State Health Helpline',
    helplineName: 'National / State Health Advice (104)',
    phone: '104',
    altNote: 'Call 108 for medical emergencies',
  },
  agri: {
    expertRole: 'Agriculture Officer / Krishi Vigyan Kendra',
    helplineName: 'Kisan Call Centre (Toll-Free)',
    phone: '18001801551',
    displayPhone: '1800-180-1551',
    altNote: 'Free expert crop advice 6 AM – 10 PM daily',
  },
  legal: {
    expertRole: 'Free Legal Aid Advocate (NALSA / DLSA)',
    helplineName: 'NALSA Legal Aid Helpline',
    phone: '15100',
    altNote: 'Or call 1915 for consumer disputes',
  },
  finance: {
    expertRole: 'Utility Billing Desk / Banking & Cyber Helpline',
    helplineName: 'Electricity Helpline (1912) / Cyber Scam (1930)',
    phone: '1912',
    altNote: 'Call 1930 immediately for UPI / OTP scams',
  },
  education: {
    expertRole: 'Citizen Service Centre (CSC) / Scheme Desk',
    helplineName: 'Citizen Helpdesk (1800-11-0001)',
    phone: '1800110001',
    displayPhone: '1800-11-0001',
    altNote: 'Visit your local government CSC center',
  },
  other: {
    expertRole: 'Trained Community Helper / Citizen Desk',
    helplineName: 'National Consumer & Citizen Helpline',
    phone: '1915',
    altNote: 'Free multilingual assistance',
  },
};

export function getHelplineForCategory(category) {
  return HELPLINES_BY_CATEGORY[category] || HELPLINES_BY_CATEGORY.other;
}

export function buildEscalationMessage(analysis, coarseLocation) {
  const helpline = getHelplineForCategory(analysis?.category);
  const redFlagsLine =
    analysis?.red_flags?.length > 0
      ? `\nWarnings: ${analysis.red_flags.join('; ')}`
      : '';
  const stepsLine = (analysis?.steps || [])
    .slice(0, 3)
    .map((s, i) => `${i + 1}. ${s}`)
    .join('\n');

  return [
    `Lifeline Lens — Human Review Request (${helpline.expertRole})`,
    `Category: ${analysis?.category?.toUpperCase()} (${analysis?.subtype || 'general'})`,
    `Urgency: ${analysis?.urgency?.toUpperCase()} | AI Confidence: ${analysis?.confidence}%`,
    `Approx Area: ${coarseLocation}`,
    `Summary: ${analysis?.summary}`,
    redFlagsLine,
    `Next steps shown:\n${stepsLine}`,
    `Note: Shared without photos or personal identity for privacy.`,
  ]
    .filter(Boolean)
    .join('\n');
}
