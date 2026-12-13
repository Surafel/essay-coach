import { describe, expect, it } from "vitest";
import { linesToParagraphs, withParagraphBreaks } from "./ocr";

describe("linesToParagraphs", () => {
  it("joins lines that only wrapped at the page edge and keeps paragraph breaks", () => {
    const raw = "Last summer i went to the beach with\nmy freind Sam. We swam alot.\n\nThe best part was\nwhen we saw a dolphin.\n";
    expect(linesToParagraphs(raw)).toBe(
      "Last summer i went to the beach with my freind Sam. We swam alot.\n\nThe best part was when we saw a dolphin.",
    );
  });

  it("rejoins words hyphenated across lines but keeps real hyphens", () => {
    expect(linesToParagraphs("We built a sand-\ncastle and a well-\nKnown tower.")).toBe("We built a sandcastle and a well- Known tower.");
  });

  it("ignores blank and whitespace-only lines", () => {
    expect(linesToParagraphs("\n  \nHello there.\n   \n\n\nBye.\n")).toBe("Hello there.\n\nBye.");
  });
});

describe("withParagraphBreaks", () => {
  const line = (text: string, y: number, x = 100) => ({ text, bbox: { x0: x, y0: y, x1: 900, y1: y + 40 } });

  it("starts a new paragraph after a blank-line-sized gap", () => {
    const lines = [line("First line of one", 100), line("paragraph here.", 160), line("Second paragraph.", 340), line("More of it.", 400)];
    expect(withParagraphBreaks(lines)).toBe("First line of one\nparagraph here.\n\nSecond paragraph.\nMore of it.");
  });

  it("starts a new paragraph at an indented line", () => {
    const lines = [line("Opening line.", 100), line("Indented start.", 160, 160), line("continues here.", 220)];
    expect(withParagraphBreaks(lines)).toBe("Opening line.\n\nIndented start.\ncontinues here.");
  });
});
