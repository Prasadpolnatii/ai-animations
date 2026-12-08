// On-screen chapter furniture, taken from the script's ON SCREEN lines and act headings.
export type ChapterMeta = { num?: number; title: string; act?: string; sub?: string };

export const CHAPTER_META: Record<string, ChapterMeta> = {
  cold_open: { title: "They Blew It Up" },
  intro: { title: "The Rules", sub: "Every object is real · every verse is shown · every rating is honest" },
  ch01_mesha: { num: 1, title: "The Mesha Stele", act: "Act I — Kings Their Enemies Couldn't Erase", sub: "c. 840 BC · Louvre, Paris" },
  ch02_black_obelisk: { num: 2, title: "The Black Obelisk", sub: "c. 825 BC · British Museum" },
  ch03_tel_dan: { num: 3, title: "The Tel Dan Stele", sub: "9th century BC · Israel Museum" },
  ch04_hezekiah: { num: 4, title: "Hezekiah's Tunnel & the King's Seal", act: "Act II — Assyria at the Gates · 701 BC", sub: "Jerusalem" },
  ch05_lachish_reliefs: { num: 5, title: "The Lachish Reliefs", sub: "c. 700 BC · British Museum" },
  ch06_sennacherib_prism: { num: 6, title: "Sennacherib's Prism", sub: "written c. 691 BC" },
  ch07_ketef_hinnom: { num: 7, title: "Ketef Hinnom", act: "Act III — Babylon and the Fire", sub: "c. 600 BC · Israel Museum" },
  ch08_babylon_chronicle: { num: 8, title: "The Babylonian Chronicle", sub: "& \"We cannot see Azekah\"" },
  ch09_jehoiachin: { num: 9, title: "Jehoiachin's Ration Tablets", sub: "c. 592 BC · Berlin" },
  ch10_cyrus: { num: 10, title: "The Cyrus Cylinder", sub: "c. 539 BC · British Museum" },
  ch11_dead_sea_scrolls: { num: 11, title: "The Dead Sea Scrolls", act: "Act IV — The Week Jesus Died", sub: "Qumran · Israel Museum" },
  ch12_caiaphas: { num: 12, title: "The Caiaphas Ossuary", sub: "1st century AD · Israel Museum" },
  ch13_pilate: { num: 13, title: "The Pilate Stone", sub: "c. AD 26–36 · Israel Museum" },
  ch14_yehohanan: { num: 14, title: "Yehohanan: The Nail", sub: "1st century AD · Israel Museum" },
  outro: { title: "The Roman Clock", sub: "& what we left out" },
};

const WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen"];
export const chapterKicker = (m: ChapterMeta, id: string) =>
  m.num ? `Chapter ${WORDS[m.num]}` : id === "intro" ? "Before we begin" : id === "outro" ? "Epilogue" : "";
