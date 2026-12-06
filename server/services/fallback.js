/**
 * Demo-proofing cached responses for Lifeline Lens.
 * Used automatically when GEMINI_API_KEY is unset, times out, or hits free-tier rate limits.
 * Includes full translations in English (en), Hindi (hi), and Gujarati (gu).
 */

const SCENARIOS = {
  'medicine-strip': {
    category: 'health',
    subtype: 'medicine safety',
    urgency: 'low',
    confidence: 86,
    needs_human: false,
    sources: [
      'Reading a Medicine Blister Strip Safely',
      'Checking Expiry Dates and Damaged Packaging',
      'Schedule H and Red Line Warning on Medicines',
    ],
    localized: {
      en: {
        summary:
          'This looks like a Paracetamol 650 mg tablet strip commonly used to ease fever or mild body pain, with expiry listed as 08/2027. Always confirm whether this medicine and strength are right for the person with a doctor or pharmacist before taking it.',
        steps: [
          'Check the expiry date (08/2027) and make sure the foil is unbroken.',
          'Confirm the exact safe schedule and dose with a doctor or local pharmacist.',
          'Do not mix with another fever or cold pill containing Paracetamol.',
          'Call 104 health helpline or visit a clinic if fever lasts over 2 days.',
        ],
        red_flags: [],
      },
      hi: {
        summary:
          'यह पैरासिटामोल 650 mg की गोली का पत्ता दिखता है, जो आमतौर पर बुखार या हल्के दर्द में दिया जाता है (समाप्ति तिथि 08/2027)। इसे लेने से पहले डॉक्टर या फार्मासिस्ट से सलाह जरूर लें कि यह आपके लिए सही है या नहीं।',
        steps: [
          'पत्ते पर समाप्ति तिथि (EXP 08/2027) और सील ठीक से जांचें।',
          'सही खुराक और समय के लिए डॉक्टर या नज़दीकी मेडिकल स्टोर के फार्मासिस्ट से पूछें।',
          'बुखार या जुकाम की कोई दूसरी गोली इसके साथ मिलाकर न लें।',
          '2 दिन से अधिक बुखार रहे तो 104 हेल्थ हेल्पलाइन पर कॉल करें या डॉक्टर को दिखाएं।',
        ],
        red_flags: [],
      },
      gu: {
        summary:
          'આ પેરાસિટામોલ 650 mg ટેબ્લેટની સ્ટ્રીપ જેવી દેખાય છે, જે સામાન્ય રીતે તાવ કે હળવા દુખાવા માટે વપરાય છે (EXP 08/2027). કોઈ પણ દવા લેતા પહેલાં ડૉક્ટર અથવા ફાર્માસિસ્ટની સલાહ અવશ્ય લો.',
        steps: [
          'દવાની એક્સપાયરી તારીખ (08/2027) અને પેકિંગ સલામત છે કે નહીં તે તપાસો.',
          'યોગ્ય માત્રા અને સમય જાણવા માટે ડૉક્ટર અથવા ફાર્માસિસ્ટને પૂછો.',
          'પેરાસિટામોલ ધરાવતી બીજી કોઈ તાવ કે શરદીની દવા સાથે ન લો.',
          'જો તાવ 2 દિવસથી વધુ રહે તો 104 હેલ્પલાઇન પર ફોન કરો અથવા દવાખાને જાઓ.',
        ],
        red_flags: [],
      },
    },
  },

  'crop-leaf': {
    category: 'agri',
    subtype: 'leaf blight',
    urgency: 'high',
    confidence: 88,
    needs_human: true,
    sources: [
      'Identifying Crop Leaf Blight Early',
      'Free Farmer Advice Kisan Call Centre and KVK',
      'Safe Pesticide Label Colors and Mixing Rules',
    ],
    localized: {
      en: {
        summary:
          'The dark brown spots with yellow rings strongly resemble crop leaf blight, a fungal infection that spreads fast during damp weather. Remove badly spotted lower leaves carefully and talk to an agriculture officer before spraying.',
        steps: [
          'Pluck and dispose of heavily spotted lower leaves away from healthy rows.',
          'Avoid evening overhead watering so leaves stay dry overnight.',
          'Check nearby plants in the same plot for spreading dark spots.',
          'Call Kisan Call Centre (1800-180-1551) to confirm the exact approved spray.',
        ],
        red_flags: [
          'Leaf blight can spread across neighboring plants within 48 hours after rain or heavy dew.',
        ],
      },
      hi: {
        summary:
          'पत्ती पर पीले घेरे वाले गहरे भूरे धब्बे लीफ ब्लाइट (झुलसा रोग) जैसे दिखते हैं। यह नमी में तेजी से फैलता है। प्रभावित निचली पत्तियों को अलग करें और छिड़काव से पहले कृषि विशेषज्ञ से बात करें।',
        steps: [
          'ज्यादा धब्बों वाली निचली पत्तियों को तोड़कर खेत से दूर नष्ट करें।',
          'शाम को ऊपर से पानी देने से बचें ताकि पत्तियां रात भर सूखी रहें।',
          'आस-पास के पौधों में भी ऐसे धब्बों की जांच करें।',
          'सही और सुरक्षित दवा जानने के लिए किसान कॉल सेंटर (1800-180-1551) पर कॉल करें।',
        ],
        red_flags: [
          'बारिश या ओस के बाद झुलसा रोग 48 घंटे में आस-पास के पौधों में तेजी से फैल सकता है।',
        ],
      },
      gu: {
        summary:
          'પાંદડા પર પીળા કિનારાવાળા ઘેરા બદામી ડાઘ પાકના સુકારા/બ્લાઇટ રોગ જેવા લાગે છે, જે ભેજવાળા વાતાવરણમાં ઝડપથી ફેલાય છે. છંટકાવ કરતા પહેલાં કૃષિ નિષ્ણાતની સલાહ લો.',
        steps: [
          'વધુ ડાઘવાળાં નીચેનાં પાંદડાં સાવચેતીપૂર્વક તોડી ખેતરથી દૂર કરો.',
          'સાંજના સમયે ઉપરથી પાણી છાંટવાનું ટાળો જેથી પાંદડાં સૂકાં રહે.',
          'બાજુના છોડમાં પણ આવા ડાઘ ફેલાયા છે કે નહીં તે તપાસો.',
          'યોગ્ય દવાની સલાહ માટે કિસાન કોલ સેન્ટર (1800-180-1551) પર ફોન કરો.',
        ],
        red_flags: [
          'વરસાદ કે ઝાકળ પછી આ રોગ 48 કલાકમાં આજુબાજુના પાકમાં ઝડપથી ફેલાઈ શકે છે.',
        ],
      },
    },
  },

  'electricity-bill': {
    category: 'finance',
    subtype: 'electricity bill',
    urgency: 'high',
    confidence: 90,
    needs_human: true,
    sources: [
      'Reading an Electricity Bill Units Arrears and Subsidy',
      'Electricity Disconnection Notice and Helpline 1912',
      'UPI OTP and KYC Scam Prevention Helpline 1930',
    ],
    localized: {
      en: {
        summary:
          'Your electricity bill totals Rs. 3,790 for 420 units: Rs. 2,840 for this month plus Rs. 950 in unpaid previous arrears. It includes a disconnection warning if unpaid after 15/12/2026. Verify your meter reading before paying.',
        steps: [
          'Compare the printed meter reading against your physical meter display.',
          'Check receipts to confirm whether the Rs. 950 arrears were already paid.',
          'Pay only through official utility counters or verified apps—never via random SMS links.',
          'Call electricity helpline 1912 if the reading looks wrong or you need more time.',
        ],
        red_flags: [
          'Disconnection warning printed if Rs. 3,790 is not cleared by 15/12/2026.',
        ],
      },
      hi: {
        summary:
          'इस बिजली बिल में कुल 3,790 रुपये देय हैं (420 यूनिट का वर्तमान बिल 2,840 रुपये + पिछला बकाया 950 रुपये)। 15/12/2026 के बाद लाइन कटने की चेतावनी है। भुगतान से पहले मीटर रीडिंग मिलाएं।',
        steps: [
          'बिल पर लिखी रीडिंग को अपने घर के बिजली मीटर से मिलाएं।',
          'पिछली रसीद जांचें कि कहीं 950 रुपये पहले ही जमा तो नहीं हो चुके हैं।',
          'भुगतान केवल आधिकारिक बिजली ऑफिस या भरोसेमंद ऐप से करें, किसी अनजान लिंक से नहीं।',
          'गलत बिल या समय बढ़ाने के लिए बिजली हेल्पलाइन 1912 पर बात करें।',
        ],
        red_flags: [
          '15/12/2026 तक बिल न भरने पर बिजली कनेक्शन कटने की चेतावनी लिखी है।',
        ],
      },
      gu: {
        summary:
          'આ વીજ બિલમાં કુલ રૂ. 3,790 ભરવાના છે: 420 યુનિટનો ચાલુ ચાર્જ રૂ. 2,840 અને અગાઉની બાકી રકમ રૂ. 950. તારીખ 15/12/2026 પછી વીજ કનેક્શન કાપવાની ચેતવણી છે.',
        steps: [
          'બિલ પર લખેલું મીટર રીડિંગ ઘરના મીટર સાથે સરખાવો.',
          'જૂની રસીદ તપાસો કે રૂ. 950 પહેલેથી ભરાઈ તો નથી ગયા ને.',
          'ફક્ત અધિકૃત વીજ ઓફિસ અથવા સત્તાવાર એપથી જ પૈસા ભરો; અજાણી લિંક પર ક્લિક ન કરો.',
          'રીડિંગ ખોટું હોય કે વધુ સમય જોઈતો હોય તો 1912 હેલ્પલાઇન પર ફોન કરો.',
        ],
        red_flags: [
          '15/12/2026 સુધીમાં રૂ. 3,790 ન ભરાય તો કનેક્શન કાપવાની ચેતવણી આપેલી છે.',
        ],
      },
    },
  },

  'legal-notice': {
    category: 'legal',
    subtype: 'loan notice',
    urgency: 'high',
    confidence: 64,
    needs_human: true,
    sources: [
      'Understanding Bank Overdue and Legal Reminder Notices',
      'Free Legal Aid Helpline 15100 NALSA',
      'Micro-Loan Interest Hidden Fees and RBI Protections',
    ],
    localized: {
      en: {
        summary:
          'This is a formal overdue loan reminder asking for Rs. 12,400 within 7 days. It is a notice to reply or settle, NOT an immediate arrest warrant. Do not panic or pay unauthorized agents in cash without a receipt.',
        steps: [
          'Check the sender bank name and match the loan account number with your passbook.',
          'Gather past EMI receipts or UPI payment proofs before replying.',
          'Call free legal aid helpline 15100 (NALSA) before signing any new document.',
          'Visit the official bank branch directly to ask about genuine repayment options.',
        ],
        red_flags: [
          '7-day formal response deadline requires prompt verification.',
          'Never transfer money to personal UPI IDs or hand cash to unverified recovery callers.',
        ],
      },
      hi: {
        summary:
          'यह बकाया लोन ईएमआई (12,400 रुपये) का औपचारिक रिमाइंडर नोटिस है, जिसमें 7 दिन में जवाब मांगा गया है। यह गिरफ्तारी वारंट नहीं है। घबराएं नहीं और बिना पक्की रसीद किसी एजेंट को नकद न दें।',
        steps: [
          'नोटिस पर लिखे बैंक का नाम और लोन खाता नंबर अपनी पासबुक से मिलाएं।',
          'पहले भरी हुई सभी ईएमआई की रसीदें या यूपीआई स्क्रीनशॉट संभाल कर रखें।',
          'किसी भी कागज पर साइन करने से पहले मुफ्त कानूनी सहायता 15100 (NALSA) पर कॉल करें।',
          'सीधे बैंक की असली शाखा में जाकर बात करें और लिखित रसीद लें।',
        ],
        red_flags: [
          '7 दिन की समय-सीमा दी गई है, इसलिए इसे अनदेखा न करें।',
          'किसी अनजान व्यक्ति के निजी यूपीआई पर पैसे न भेजें।',
        ],
      },
      gu: {
        summary:
          'આ બાકી લોન હપ્તા (રૂ. 12,400) માટે 7 દિવસમાં જવાબ આપવાની નોટિસ છે. આ ધરપકડનું વોરંટ નથી. ગભરાશો નહીં અને પાકી રસીદ વગર કોઈ એજન્ટને રોકડા પૈસા ન આપો.',
        steps: [
          'નોટિસમાં લખેલ બેંકનું નામ અને લોન ખાતા નંબર તમારી પાસબુક સાથે તપાસો.',
          'અગાઉ ભરેલા હપ્તાની રસીદ કે યુપીઆઈ પુરાવા સાથે રાખો.',
          'કોઈ પણ નવા કાગળ પર સહી કરતા પહેલાં મફત કાનૂની સહાય 15100 (NALSA) પર ફોન કરો.',
          'સીધા બેંકની શાખામાં જઈને સત્તાવાર સમાધાન કે હપ્તાની વાત કરો.',
        ],
        red_flags: [
          '7 દિવસની સમયમર્યાદા આપેલી હોવાથી ઝડપથી ચકાસણી કરવી જરૂરી છે.',
          'કોઈ અજાણ્યા વ્યક્તિના અંગત ખાતામાં પૈસા ટ્રાન્સફર ન કરો.',
        ],
      },
    },
  },

  'govt-form': {
    category: 'education',
    subtype: 'scheme form',
    urgency: 'low',
    confidence: 87,
    needs_human: false,
    sources: [
      'PM-KISAN Income Support and e-KYC Basics',
      'Official Forms and Avoiding Bribes or Agents',
      'PMFBY Crop Insurance Loss Reporting Window',
    ],
    localized: {
      en: {
        summary:
          'This is a government farmer welfare form asking for your Aadhaar number, bank account with IFSC code, and land record (Khasra) number. Keep exact photocopies ready and submit only at an official CSC or agriculture desk—never pay middlemen.',
        steps: [
          'Write your name and bank details exactly as printed on your Aadhaar and passbook.',
          'Keep self-attested copies of Aadhaar, bank passbook, and land record (Khasra/7-12).',
          'Verify that your Aadhaar is linked to your active bank account for DBT transfers.',
          'Submit at a government Common Service Centre (CSC) and collect a stamped receipt.',
        ],
        red_flags: [],
      },
      hi: {
        summary:
          'यह सरकारी किसान कल्याण योजना का फॉर्म है, जिसमें आधार नंबर, बैंक खाता व IFSC और जमीन का खसरा नंबर भरना है। विवरण आधार और पासबुक के अनुसार भरें और किसी बिचौलिए को पैसे दिए बिना CSC या कृषि कार्यालय में जमा करें।',
        steps: [
          'नाम और बैंक जानकारी बिल्कुल आधार कार्ड और पासबुक जैसी ही लिखें।',
          'आधार, बैंक पासबुक और जमीन की नकल (खसरा/खतौनी) की स्व-प्रमाणित कॉपी लगाएं।',
          'जांच लें कि आपका बैंक खाता आधार डीबीटी (DBT) से जुड़ा हो।',
          'सरकारी CSC केंद्र या ब्लॉक ऑफिस में जमा करके पावती रसीद जरूर लें।',
        ],
        red_flags: [],
      },
      gu: {
        summary:
          'આ સરકારી ખેડૂત સહાય યોજનાનું ફોર્મ છે, જેમાં આધાર નંબર, બેંક ખાતું અને IFSC કોડ તથા જમીનનો ખાતા/ખસરા નંબર ભરવાનો છે. કોઈ દલાલને પૈસા આપ્યા વગર સત્તાવાર CSC કેન્દ્ર પર જમા કરો.',
        steps: [
          'નામ અને બેંક વિગતો આધાર કાર્ડ અને પાસબુક મુજબ જ ભરો.',
          'આધાર કાર્ડ, બેંક પાસબુક અને જમીનના 7/12 ઉતારાની નકલ સાથે જોડો.',
          'તમારું બેંક ખાતું આધાર DBT સાથે લિંક છે તેની ખાતરી કરો.',
          'સરકારી CSC કેન્દ્ર અથવા કૃષિ કચેરીમાં ફોર્મ આપીને પહોંચ અવશ્ય લો.',
        ],
        red_flags: [],
      },
    },
  },
};

function detectScenarioKey({ sampleId = '', question = '', filename = '' }) {
  if (sampleId && SCENARIOS[sampleId]) return sampleId;
  const hint = `${sampleId} ${filename} ${question}`.toLowerCase();
  if (/medicine|tablet|pill|paracetamol|dolo|strip|fever|syrup|exp|दवा|बुखार|દવા|તાવ/.test(hint)) {
    return 'medicine-strip';
  }
  if (/leaf|crop|blight|spot|plant|pest|farm|पत्ती|फसल|खेती|પાંદ|પાક|ખેતી/.test(hint)) {
    return 'crop-leaf';
  }
  if (/electric|bill|kwh|unit|meter|disconnection|बिजली|बिल|વીજ|બિલ/.test(hint)) {
    return 'electricity-bill';
  }
  if (/legal|notice|loan|emi|court|overdue|नोटिस|लोन|નોટિસ|લોન/.test(hint)) {
    return 'legal-notice';
  }
  if (/form|kisan|scheme|aadhaar|yojana|khasra|फॉर्म|योजना|ફોર્મ|યોજના/.test(hint)) {
    return 'govt-form';
  }
  return null;
}

export function getFallbackAnalysis({
  sampleId = '',
  question = '',
  filename = '',
  language = 'en',
  retrievedSources = [],
}) {
  const key = detectScenarioKey({ sampleId, question, filename });
  const langKey = ['en', 'hi', 'gu'].includes(language) ? language : 'en';

  if (!key) {
    const customFallback = {
      en: {
        summary:
          'Demo mode cannot read brand-new custom photos without a Gemini API key in .env. Please add GEMINI_API_KEY in .env for live AI vision, or choose one of the 5 demo samples or ask a specific question.',
        steps: [
          'Add your free GEMINI_API_KEY in .env and restart the server for live photo analysis.',
          'Or tap one of the 5 built-in demo samples (Medicine, Leaf, Bill, Notice, Form).',
          'Or describe what you see in the text/voice box so our 32-document guide can help.',
        ],
        red_flags: ['Live vision AI key not yet set in .env — showing offline safe guidance.'],
      },
      hi: {
        summary:
          'डेमो मोड में नई फोटो पढ़ने के लिए .env में GEMINI_API_KEY जोड़ना जरूरी है। लाइव जांच के लिए कुंजी जोड़ें या नीचे दिए गए 5 डेमो नमूनों में से चुनें।',
        steps: [
          'लाइव फोटो विश्लेषण के लिए .env में अपनी मुफ्त GEMINI_API_KEY जोड़ें।',
          'या 5 डेमो नमूनों (दवा, पत्ती, बिल, नोटिस, फॉर्म) में से कोई एक चुनें।',
          'या अपने सवाल को माइक से बोलें या लिखें ताकि 32 गाइड से मदद मिल सके।',
        ],
        red_flags: ['.env में लाइव Gemini API कुंजी सेट नहीं है।'],
      },
      gu: {
        summary:
          'ડેમો મોડમાં નવો ફોટો વાંચવા માટે .env માં GEMINI_API_KEY ઉમેરવી જરૂરી છે. લાઇવ ફોટો તપાસ માટે કી ઉમેરો અથવા 5 ડેમો નમૂનાઓમાંથી પસંદ કરો.',
        steps: [
          'લાઇવ ફોટો વિશ્લેષણ માટે .env માં મફત GEMINI_API_KEY ઉમેરો.',
          'અથવા 5 ડેમો નમૂનાઓ (દવા, પાંદડું, બિલ, નોટિસ, ફોર્મ) માંથી એક પસંદ કરો.',
          'અથવા માઇક દ્વારા બોલીને કે લખીને તમારો પ્રશ્ન પૂછો.',
        ],
        red_flags: ['.env માં લાઇવ Gemini API કી ઉમેરેલી નથી.'],
      },
    };
    const copy = customFallback[langKey] || customFallback.en;
    return {
      category: 'other',
      subtype: 'custom photo',
      summary: copy.summary,
      steps: copy.steps,
      urgency: 'low',
      confidence: 45,
      sources: retrievedSources.slice(0, 3),
      needs_human: true,
      red_flags: copy.red_flags,
    };
  }

  const scenario = SCENARIOS[key];
  const copy = scenario.localized[langKey] || scenario.localized.en;

  const mergedSources =
    retrievedSources.length > 0
      ? Array.from(new Set([...scenario.sources.slice(0, 2), ...retrievedSources.slice(0, 2)])).slice(0, 3)
      : scenario.sources;

  return {
    category: scenario.category,
    subtype: scenario.subtype,
    summary: copy.summary,
    steps: copy.steps,
    urgency: scenario.urgency,
    confidence: scenario.confidence,
    sources: mergedSources,
    needs_human: scenario.needs_human,
    red_flags: copy.red_flags,
  };
}
