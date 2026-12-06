import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { contactSchema, contactMailto } from "./contact-validation";
import { decodeEditorialText, cleanEditorialUrl } from "./editorial-cleanup";
import { externalUrl } from "./external-content";

const contact = { name: "Mathys Gautier", phone: "", subject: "Idée de reportage" as const, subject_other: "", message: "Une proposition de reportage suffisamment détaillée." };
describe("audit priorities", () => {
  it("allows contact without a telephone number", () => {
    assert.equal(contactSchema.safeParse(contact).success, true);
    assert.equal(decodeURIComponent(contactMailto(contact)).includes("Tél."), false);
  });
  it("rejects invalid optional telephone numbers", () => {
    assert.equal(contactSchema.safeParse({ ...contact, phone: "abc" }).success, false);
  });
  it("requires the subject and limits message length", () => {
    assert.equal(contactSchema.safeParse({ ...contact, subject: "" }).success, false);
    assert.equal(contactSchema.safeParse({ ...contact, message: "a".repeat(3001) }).success, false);
    assert.equal(contactSchema.safeParse({ ...contact, subject: "Autre" }).success, false);
  });
  it("encodes mail parameters without injecting another recipient", () => {
    const url = new URL(contactMailto({ ...contact, message: contact.message + "&bcc=intrus@example.com" }));
    assert.equal(url.searchParams.has("bcc"), false);
  });
  it("decodes the GRDF excerpt as plain text", () => {
    assert.equal(decodeEditorialText("C&rsquo;est au retour des vacances d&rsquo;&eacute;t&eacute;"), "C’est au retour des vacances d’été");
  });
  it("removes tracking without removing podcast episode selectors", () => {
    assert.equal(cleanEditorialUrl("https://x.com/mathysgtr?s=11"), "https://x.com/mathysgtr");
    assert.equal(cleanEditorialUrl("https://www.leparisien.fr/article.php?ts=1784465802265"), "https://www.leparisien.fr/article.php");
    assert.equal(cleanEditorialUrl("https://podcasts.apple.com/fr/podcast/test?id=42&i=123&utm_source=test"), "https://podcasts.apple.com/fr/podcast/test?id=42&i=123");
  });
  it("rejects unsafe external preview destinations", () => {
    assert.equal(externalUrl("javascript:alert(1)"), null);
    assert.equal(externalUrl("https://user:password@example.com/"), null);
    assert.equal(externalUrl("https://127.0.0.1/"), null);
    assert.equal(externalUrl("https://datawrapper.dwcdn.net/TLURu/2/"), "https://datawrapper.dwcdn.net/TLURu/2/");
  });
});