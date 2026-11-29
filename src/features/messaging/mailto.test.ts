import { describe, expect, it } from "vitest";
import { buildMailto, isValidEmail, normalizeEmail, splitRecipients } from "./mailto";

describe("recipients", () => {
  it("uses To for one recipient and Bcc for several, without duplicates", () => {
    expect(splitRecipients(["a@x.pl"])).toEqual({ to: ["a@x.pl"], bcc: [] });
    expect(splitRecipients(["A@x.pl", "b@x.pl", "a@X.pl "])).toEqual({ to: [], bcc: ["a@x.pl", "b@x.pl"] });
    expect(splitRecipients([])).toEqual({ to: [], bcc: [] });
  });

  it("validates and normalizes addresses", () => {
    expect(normalizeEmail("  Jan@Przyklad.PL ")).toBe("jan@przyklad.pl");
    expect(isValidEmail("jan@przyklad.pl")).toBe(true);
    for (const bad of ["", "jan", "jan@", "jan@x", "a b@x.pl", "a@x.pl,b@x.pl"]) expect(isValidEmail(bad)).toBe(false);
  });
});

describe("mailto link", () => {
  it("encodes subject and body including Polish characters and line breaks", () => {
    const link = buildMailto({ to: ["a@x.pl"], bcc: [] }, "Żółć & co", "Linia 1\nLinia 2?");
    expect(link).toBe("mailto:a%40x.pl?subject=%C5%BB%C3%B3%C5%82%C4%87%20%26%20co&body=Linia%201%0ALinia%202%3F");
  });

  it("puts group recipients in bcc with an empty To", () => {
    const link = buildMailto({ to: [], bcc: ["a@x.pl", "b@x.pl"] }, "T", "B");
    expect(link).toBe("mailto:?bcc=a%40x.pl,b%40x.pl&subject=T&body=B");
  });
});
