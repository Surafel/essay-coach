export const TRANSITIONS = [
  "first", "firstly", "second", "secondly", "third", "next", "then", "finally", "lastly",
  "also", "in addition", "additionally", "furthermore", "moreover", "besides",
  "however", "but", "although", "even though", "on the other hand", "in contrast", "instead",
  "nevertheless", "nonetheless", "yet", "whereas", "while",
  "because", "so", "therefore", "thus", "as a result", "consequently", "since", "hence",
  "for example", "for instance", "such as", "in particular", "specifically",
  "in conclusion", "to sum up", "overall", "in summary", "ultimately", "to conclude",
  "meanwhile", "afterwards", "later", "before", "after", "eventually", "similarly", "likewise",
  "in fact", "indeed", "of course", "after all",
];

export const CONCLUSION_MARKERS = [
  "in conclusion", "to conclude", "to sum up", "in summary", "overall", "all in all",
  "in the end", "ultimately", "that is why", "this is why", "for these reasons",
];

export const EXAMPLE_MARKERS = [
  "for example", "for instance", "such as", "because", "this shows", "this means",
  "according to", "evidence", "research", "studies", "once", "when i", "i remember",
];

/** Vague or overused words that usually have a stronger, more precise alternative. */
export const VAGUE_WORDS: Record<string, string[]> = {
  good: ["excellent", "helpful", "enjoyable", "valuable", "skilled"],
  bad: ["harmful", "unpleasant", "poor", "disappointing", "dangerous"],
  nice: ["kind", "pleasant", "friendly", "delightful", "thoughtful"],
  big: ["huge", "enormous", "massive", "vast", "significant"],
  small: ["tiny", "slight", "compact", "minor", "little"],
  thing: ["object", "idea", "item", "issue", "detail"],
  things: ["objects", "ideas", "items", "issues", "details"],
  stuff: ["belongings", "materials", "items", "equipment", "possessions"],
  got: ["received", "earned", "became", "obtained", "found"],
  get: ["receive", "earn", "become", "obtain", "reach"],
  a_lot: ["many", "much", "plenty", "frequently", "greatly"],
  very: ["(choose a stronger word instead)"],
  really: ["(choose a stronger word instead)"],
  fun: ["exciting", "entertaining", "thrilling", "amusing", "enjoyable"],
  sad: ["miserable", "heartbroken", "gloomy", "upset", "downcast"],
  happy: ["delighted", "thrilled", "cheerful", "content", "overjoyed"],
  said: ["explained", "replied", "whispered", "shouted", "announced"],
  went: ["walked", "hurried", "travelled", "wandered", "rushed"],
  awesome: ["impressive", "remarkable", "outstanding", "spectacular"],
  cool: ["impressive", "interesting", "clever", "stylish"],
};

export const STOPWORDS = new Set(
  (
    "a an the and or but if then so of to in on at by for with from up down out over under " +
    "is am are was were be been being have has had do does did will would can could should may might must " +
    "i me my mine we us our you your he him his she her it its they them their this that these those " +
    "there here what which who whom when where why how not no yes all any some each every more most " +
    "very really just also too as than into about because while after before again only own same such " +
    "other both few many much one two"
  ).split(" "),
);

export const FIRST_PERSON = new Set(["i", "me", "my", "mine", "we", "us", "our"]);
