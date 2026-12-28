const file = import.meta.glob<string[][]>("../data/quran-plain.json", { import: "default" })

/** Every ayah without vowel marks, per surah: about 200 KB, loaded when words are counted. */
export async function loadQuranPlain(): Promise<string[][]> {
  const load = file["../data/quran-plain.json"]
  if (!load) throw new Error("Missing src/data/quran-plain.json")
  return load()
}
