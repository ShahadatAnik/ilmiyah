import type { QuotedId } from "@/lib/quran-stats"

/** The texts beside the figures on /quran-data, English then Bangla. */
type Text = readonly [en: string, bn: string]

/** The 25 prophets named in the Quran, by the ids of src/data/quran-stats.json. */
export const prophetNames: Record<string, Text> = {
  musa: ["Musa (Moses)", "মূসা"],
  ibrahim: ["Ibrahim (Abraham)", "ইবরাহীম"],
  nuh: ["Nuh (Noah)", "নূহ"],
  yusuf: ["Yusuf (Joseph)", "ইউসুফ"],
  lut: ["Lut (Lot)", "লূত"],
  adam: ["Adam", "আদম"],
  isa: ["Isa (Jesus)", "ঈসা"],
  harun: ["Harun (Aaron)", "হারূন"],
  ishaq: ["Ishaq (Isaac)", "ইসহাক"],
  sulayman: ["Sulayman (Solomon)", "সুলাইমান"],
  dawud: ["Dawud (David)", "দাঊদ"],
  yaqub: ["Yaqub (Jacob)", "ইয়াকূব"],
  ismail: ["Ismail (Ishmael)", "ইসমাঈল"],
  shuayb: ["Shuayb", "শুআইব"],
  salih: ["Salih", "সালিহ"],
  hud: ["Hud", "হূদ"],
  zakariya: ["Zakariya (Zechariah)", "যাকারিয়া"],
  yahya: ["Yahya (John)", "ইয়াহইয়া"],
  ayyub: ["Ayyub (Job)", "আইয়ূব"],
  yunus: ["Yunus (Jonah)", "ইউনুস"],
  muhammad: ["Muhammad ﷺ", "মুহাম্মাদ ﷺ"],
  idris: ["Idris", "ইদরীস"],
  "dhul-kifl": ["Dhul-Kifl", "যুলকিফল"],
  ilyas: ["Ilyas (Elijah)", "ইলিয়াস"],
  "al-yasa": ["Al-Yasa (Elisha)", "আল-ইয়াসা"],
}

/** What the most written words mean; one spelling can be more than one word. */
export const wordMeanings: Record<string, Text> = {
  من: ["from, of; who", "থেকে; যে"],
  الله: ["Allah", "আল্লাহ"],
  في: ["in", "মধ্যে"],
  ما: ["what; not", "যা; না"],
  إن: ["indeed; if", "নিশ্চয়ই; যদি"],
  لا: ["no, not", "না, নেই"],
  الذين: ["those who", "যারা"],
  على: ["on, upon", "উপর"],
  إلا: ["except", "ছাড়া"],
  ولا: ["and not", "এবং না"],
}

interface QuotedGroup {
  ids: readonly QuotedId[]
  /** The figures as they are usually quoted, in the order of `ids`. */
  quoted: readonly number[]
  /** What is counted here and what isn't. */
  rule: Text
}

export const quotedWords: Record<QuotedId, Text> = {
  day: ["Day", "দিন"],
  month: ["Month", "মাস"],
  dunya: ["This world (dunya)", "দুনিয়া"],
  akhirah: ["The hereafter (akhirah)", "আখিরাত"],
  man: ["Man", "পুরুষ"],
  woman: ["Woman", "নারী"],
  angel: ["Angels", "ফেরেশতা"],
  satan: ["Satan, devils", "শয়তান"],
  sea: ["Sea", "সমুদ্র"],
  land: ["Land", "স্থল"],
}

export const quotedGroups: readonly QuotedGroup[] = [
  {
    ids: ["day"],
    quoted: [365],
    rule: [
      "The singular “day” (yawm), alone or with “the”, “and”, “so”, “by” or “to” joined on. Left out: “two days”, “days”, “that day” (yawma'idhin), “your day” and “their day”.",
      "একবচনের “দিন” (ইয়াওম), একা অথবা আলিফ-লাম, ওয়া, ফা, বা ও লাম যুক্ত। ধরা হয়নি: “দুই দিন”, “দিনগুলো”, “সেদিন” (ইয়াওমাইযিন), “তোমাদের দিন” ও “তাদের দিন”।",
    ],
  },
  {
    ids: ["month"],
    quoted: [12],
    rule: [
      "The singular “month” (shahr). Left out: “two months” and the plurals.",
      "একবচনের “মাস” (শাহর)। ধরা হয়নি: “দুই মাস” ও বহুবচনগুলো।",
    ],
  },
  {
    ids: ["dunya", "akhirah"],
    quoted: [115, 115],
    rule: [
      "The two words wherever they are written. In a few ayahs they mean something else: “the nearer side” of a valley in 8:42, “the last religion” in 38:7.",
      "শব্দ দুটি যেখানেই লেখা আছে। কয়েকটি আয়াতে অর্থ আলাদা: ৮:৪২-এ উপত্যকার “নিকটবর্তী প্রান্ত”, ৩৮:৭-এ “শেষ ধর্মাদর্শ”।",
    ],
  },
  {
    ids: ["man", "woman"],
    quoted: [24, 24],
    rule: [
      "The singular “a man” (rajul) and “a woman” or “wife” (imra'ah). Left out: “two men”, “two women” and the plurals.",
      "একবচনের “পুরুষ” (রাজুল) এবং “নারী” বা “স্ত্রী” (ইমরাআহ)। ধরা হয়নি: “দুই পুরুষ”, “দুই নারী” ও বহুবচনগুলো।",
    ],
  },
  {
    ids: ["angel", "satan"],
    quoted: [88, 88],
    rule: [
      "Singular, dual and plural together. “King” (malik) has the same letters as “angel” (malak) and is left out.",
      "একবচন, দ্বিবচন ও বহুবচন একসঙ্গে। “বাদশাহ” (মালিক) ও “ফেরেশতা” (মালাক) একই অক্ষরে লেখা হয়; “বাদশাহ” ধরা হয়নি।",
    ],
  },
  {
    ids: ["sea", "land"],
    quoted: [32, 13],
    rule: [
      "The singular “sea” (bahr) and “land” (barr). Left out: “righteousness” (birr), spelled like “land”, and al-Barr, a name of Allah, in 52:28.",
      "একবচনের “সমুদ্র” (বাহর) ও “স্থল” (বার্‌র)। ধরা হয়নি: একই অক্ষরে লেখা “পুণ্য” (বির্‌র) এবং ৫২:২৮-এর আল-বার্‌র, যা আল্লাহর একটি নাম।",
    ],
  },
]

/** Phrases whose letter values are often quoted. */
export const abjadPhrases: readonly { text: string; name: Text; value: number; note?: Text }[] = [
  {
    text: "بسم الله الرحمن الرحيم",
    name: ["Bismillahir-Rahmanir-Rahim", "বিসমিল্লাহির রাহমানির রাহীম"],
    value: 786,
  },
  {
    text: "الرحمن الرحيم",
    name: ["Ar-Rahman Ar-Rahim", "আর-রাহমান আর-রাহীম"],
    value: 618,
  },
  {
    text: "لا إله إلا الله محمد رسول الله",
    name: ["The Shahada", "কালিমা"],
    value: 619,
  },
  {
    text: "حديد",
    name: ["Hadid, “iron”", "হাদীদ, অর্থাৎ “লোহা”"],
    value: 26,
    note: ["26 is also the atomic number of iron.", "লোহার পারমাণবিক সংখ্যাও ২৬।"],
  },
  {
    text: "الحديد",
    name: ["Al-Hadid, the surah's name", "আল-হাদীদ, সূরার নাম"],
    value: 57,
    note: [
      "Al-Hadid is also surah number 57, half of 114.",
      "আল-হাদীদ কুরআনের ৫৭ নম্বর সূরাও, যা ১১৪-এর অর্ধেক।",
    ],
  },
]

/** The talk that the patterns on the page were taken from. */
export const patternsTalk = "https://www.youtube.com/watch?v=IIL4eYft1mU&t=2100s"

/** Words to try in the counter. */
export const sampleWords: readonly { word: string; meaning: Text }[] = [
  { word: "رحمة", meaning: ["mercy", "রহমত"] },
  { word: "الجنة", meaning: ["the garden", "জান্নাত"] },
  { word: "النار", meaning: ["the fire", "আগুন"] },
  { word: "الصلاة", meaning: ["the prayer", "সালাত"] },
  { word: "نور", meaning: ["light", "নূর"] },
  { word: "القرآن", meaning: ["the Quran", "কুরআন"] },
]
