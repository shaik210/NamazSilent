export type ReflectionKind = 'quran' | 'hadith';

export type ReflectionTopic =
  | 'all'
  | 'prayer'
  | 'peace'
  | 'gratitude'
  | 'character';

export interface ReflectionItem {
  id: string;
  kind: ReflectionKind;
  topic: Exclude<ReflectionTopic, 'all'>;
  arabic?: string;
  text: string;
  source: string;
  note?: string;
}

export const TOPIC_OPTIONS: Array<{id: ReflectionTopic; label: string}> = [
  {id: 'all', label: 'All'},
  {id: 'prayer', label: 'Prayer'},
  {id: 'peace', label: 'Peace'},
  {id: 'gratitude', label: 'Gratitude'},
  {id: 'character', label: 'Character'},
];

export const QURAN_REFLECTIONS: ReflectionItem[] = [
  {
    id: 'q1',
    kind: 'quran',
    topic: 'prayer',
    arabic:
      'وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ وَإِنَّهَا لَكَبِيرَةٌ إِلَّا عَلَى الْخَاشِعِينَ',
    text: 'And seek help through patience and prayer, and indeed, it is difficult except for the humbly submissive.',
    source: 'Surah Al-Baqarah 2:45',
    note: 'A quiet pause for salah steadies the heart through every busy day.',
  },
  {
    id: 'q2',
    kind: 'quran',
    topic: 'peace',
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    text: 'Unquestionably, by the remembrance of Allah hearts are assured.',
    source: 'Surah Ar-Ra’d 13:28',
    note: 'Let silence replace notifications for a few peaceful minutes.',
  },
  {
    id: 'q3',
    kind: 'quran',
    topic: 'prayer',
    arabic:
      'إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ ۗ وَلَذِكْرُ اللَّهِ أَكْبَرُ',
    text: 'Indeed, prayer prohibits immorality and wrongdoing, and the remembrance of Allah is greater.',
    source: 'Surah Al-Ankabut 29:45',
  },
  {
    id: 'q4',
    kind: 'quran',
    topic: 'peace',
    arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    text: 'For indeed, with hardship comes ease. Indeed, with hardship comes ease.',
    source: 'Surah Ash-Sharh 94:5–6',
  },
  {
    id: 'q5',
    kind: 'quran',
    topic: 'gratitude',
    arabic: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    text: 'If you are grateful, I will surely increase you in favor.',
    source: 'Surah Ibrahim 14:7',
  },
  {
    id: 'q6',
    kind: 'quran',
    topic: 'prayer',
    arabic:
      'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    text: 'O you who have believed, seek help through patience and prayer. Indeed, Allah is with the patient.',
    source: 'Surah Al-Baqarah 2:153',
  },
  {
    id: 'q7',
    kind: 'quran',
    topic: 'prayer',
    arabic:
      'حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ وَقُومُوا لِلَّهِ قَانِتِينَ',
    text: 'Maintain with care the obligatory prayers and the middle prayer, and stand before Allah devoutly obedient.',
    source: 'Surah Al-Baqarah 2:238',
  },
  {
    id: 'q8',
    kind: 'quran',
    topic: 'prayer',
    arabic:
      'إِنَّنِي أَنَا اللَّهُ لَا إِلَٰهَ إِلَّا أَنَا فَاعْبُدْنِي وَأَقِمِ الصَّلَاةَ لِذِكْرِي',
    text: 'Indeed, I am Allah. There is no deity except Me, so worship Me and establish prayer for My remembrance.',
    source: 'Surah Ta-Ha 20:14',
  },
  {
    id: 'q9',
    kind: 'quran',
    topic: 'prayer',
    arabic:
      'قَدْ أَفْلَحَ الْمُؤْمِنُونَ ۝ الَّذِينَ هُمْ فِي صَلَاتِهِمْ خَاشِعُونَ',
    text: 'Certainly will the believers have succeeded: those who are humbly submissive during their prayer.',
    source: 'Surah Al-Mu’minun 23:1–2',
    note: 'Silencing your phone protects your focus (khushu) and those beside you.',
  },
  {
    id: 'q10',
    kind: 'quran',
    topic: 'gratitude',
    arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    text: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
    source: 'Surah Al-Baqarah 2:152',
  },
  {
    id: 'q11',
    kind: 'quran',
    topic: 'peace',
    arabic: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    text: 'And whoever relies upon Allah—then He is sufficient for him.',
    source: 'Surah At-Talaq 65:3',
  },
  {
    id: 'q12',
    kind: 'quran',
    topic: 'prayer',
    arabic:
      'يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا نُودِيَ لِلصَّلَاةِ مِن يَوْمِ الْجُمُعَةِ فَاسْعَوْا إِلَىٰ ذِكْرِ اللَّهِ وَذَرُوا الْبَيْعَ',
    text: 'O you who have believed, when the call is made for prayer on Friday, proceed to the remembrance of Allah and leave trade.',
    source: 'Surah Al-Jumu’ah 62:9',
    note: 'Especially fitting for Friday Jumu’ah.',
  },
  {
    id: 'q13',
    kind: 'quran',
    topic: 'peace',
    arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    text: 'Allah does not burden a soul beyond what it can bear.',
    source: 'Surah Al-Baqarah 2:286',
  },
  {
    id: 'q14',
    kind: 'quran',
    topic: 'character',
    arabic:
      'لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا',
    text: 'Do not despair of the mercy of Allah. Indeed, Allah forgives all sins.',
    source: 'Surah Az-Zumar 39:53',
  },
];

export const HADITH_REFLECTIONS: ReflectionItem[] = [
  {
    id: 'h1',
    kind: 'hadith',
    topic: 'prayer',
    text: 'The prayer offered in congregation is twenty-seven times superior to the prayer offered alone.',
    source: 'Sahih al-Bukhari 645 · Sahih Muslim 650',
  },
  {
    id: 'h2',
    kind: 'hadith',
    topic: 'prayer',
    text: 'When any one of you stands in prayer, he is speaking privately with his Lord.',
    source: 'Sahih al-Bukhari 405 · Sahih Muslim 547',
    note: 'Give that conversation your undivided quiet.',
  },
  {
    id: 'h3',
    kind: 'hadith',
    topic: 'prayer',
    text: 'The closest that a servant comes to his Lord is when he is in prostration (sujud), so increase your supplications there.',
    source: 'Sahih Muslim 482',
  },
  {
    id: 'h4',
    kind: 'hadith',
    topic: 'prayer',
    text: 'If there were a river by the door of one of you in which he bathed five times a day, would any dirt remain on him? That is the example of the five daily prayers.',
    source: 'Sahih al-Bukhari 528 · Sahih Muslim 667',
  },
  {
    id: 'h5',
    kind: 'hadith',
    topic: 'prayer',
    text: 'The two rak’ahs of Fajr are better than this world and all that it contains.',
    source: 'Sahih Muslim 725',
  },
  {
    id: 'h6',
    kind: 'hadith',
    topic: 'character',
    text: 'The most beloved deeds to Allah are those that are most consistent, even if they are small.',
    source: 'Sahih al-Bukhari 6464 · Sahih Muslim 783',
  },
  {
    id: 'h7',
    kind: 'hadith',
    topic: 'character',
    text: 'Your smiling in the face of your brother is charity.',
    source: 'Jami’ at-Tirmidhi 1956',
  },
  {
    id: 'h8',
    kind: 'hadith',
    topic: 'peace',
    text: 'Be mindful of Allah, and He will protect you. Be mindful of Allah, and you will find Him in front of you.',
    source: 'Jami’ at-Tirmidhi 2516',
  },
  {
    id: 'h9',
    kind: 'hadith',
    topic: 'gratitude',
    text: 'How wonderful is the affair of the believer, for all his affairs are good: if ease comes, he is grateful; if hardship comes, he is patient.',
    source: 'Sahih Muslim 2999',
  },
  {
    id: 'h10',
    kind: 'hadith',
    topic: 'character',
    text: 'The merciful are shown mercy by the Most Merciful. Be merciful to those on earth, and the One above the heavens will have mercy upon you.',
    source: 'Jami’ at-Tirmidhi 1924',
  },
  {
    id: 'h11',
    kind: 'hadith',
    topic: 'gratitude',
    text: 'Cleanliness is half of faith, and saying “Alhamdulillah” fills the scale.',
    source: 'Sahih Muslim 223',
  },
  {
    id: 'h12',
    kind: 'hadith',
    topic: 'prayer',
    text: 'When you hear the Iqamah, proceed to offer the prayer with calmness and serenity, and do not make haste.',
    source: 'Sahih al-Bukhari 636',
  },
  {
    id: 'h13',
    kind: 'hadith',
    topic: 'character',
    text: 'Actions are judged by intentions, and every person will receive what they intended.',
    source: 'Sahih al-Bukhari 1 · Sahih Muslim 1907',
  },
  {
    id: 'h14',
    kind: 'hadith',
    topic: 'gratitude',
    text: 'He who does not thank people does not thank Allah.',
    source: 'Sunan Abi Dawud 4811 · Jami’ at-Tirmidhi 1954',
  },
];

export const ALL_REFLECTIONS: ReflectionItem[] = [
  ...QURAN_REFLECTIONS,
  ...HADITH_REFLECTIONS,
];

export function dayOfYear(ms: number): number {
  const date = new Date(ms);
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
}

export function getDailyQuranIndex(ms: number): number {
  // Feature Surah Al-Jumu'ah on Fridays!
  if (new Date(ms).getDay() === 5) {
    const fridayIdx = QURAN_REFLECTIONS.findIndex(item => item.id === 'q12');
    if (fridayIdx >= 0) {
      return fridayIdx;
    }
  }
  return dayOfYear(ms) % QURAN_REFLECTIONS.length;
}

export function getDailyHadithIndex(ms: number): number {
  return (dayOfYear(ms) * 3) % HADITH_REFLECTIONS.length;
}

export function formatShareMessage(item: ReflectionItem): string {
  const parts: string[] = [];
  if (item.arabic) {
    parts.push(item.arabic);
  }
  parts.push(`“${item.text}”`);
  parts.push(`— ${item.source}`);
  parts.push('', 'Shared from NamazSilent');
  return parts.join('\n');
}

export interface DuaItem {
  id: string;
  title: string;
  arabic: string;
  transliteration: string;
  translation: string;
  source: string;
}

export const RAMADAN_DUAS: DuaItem[] = [
  {
    id: 'dua_sehri',
    title: 'Intention for Fasting (Sehri)',
    arabic: 'وَبِصَوْمِ غَدٍ نَّوَيْتُ مِنْ شَهْرِ رَمَضَانَ',
    transliteration: 'Wa bi-sawmi ghadin nawaytu min shahri Ramadan',
    translation:
      'I intend to keep the fast for tomorrow in the month of Ramadan.',
    source: 'Traditional Niyyah (intention is in the heart)',
  },
  {
    id: 'dua_iftar',
    title: 'Dua at Iftar',
    arabic:
      'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ',
    transliteration:
      'Dhahaba al-zama’u wabtallatil-‘uruqu wa thabatal-ajru in sha’ Allah',
    translation:
      'The thirst has gone, the veins are moistened, and the reward is confirmed, if Allah wills.',
    source: 'Sunan Abi Dawud 2357',
  },
  {
    id: 'dua_qadr',
    title: 'Dua for Laylatul Qadr',
    arabic:
      'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    transliteration: 'Allahumma innaka ‘afuwwun tuhibbul-‘afwa fa‘fu ‘anni',
    translation:
      'O Allah, You are Most Forgiving and You love forgiveness, so forgive me.',
    source: 'Jami’ at-Tirmidhi 3513',
  },
];
