import { readFile } from "node:fs/promises";

const htmlPath = new URL("./index.html", import.meta.url);
const html = await readFile(htmlPath, "utf8");

const failures = [];

function requireMatch(description, pattern) {
  if (!pattern.test(html)) {
    failures.push(description);
  }
}

requireMatch("index.html must declare the English language", /<html\s+[^>]*lang=["']en["']/i);
requireMatch("index.html must include a viewport meta tag", /<meta\s+[^>]*name=["']viewport["']/i);
requireMatch("index.html must include semantic header, nav, main, and footer elements", /<header[\s>]/i);
requireMatch("index.html must include semantic nav element", /<nav[\s>]/i);
requireMatch("index.html must include semantic main element", /<main[\s>]/i);
requireMatch("index.html must include semantic footer element", /<footer[\s>]/i);
requireMatch("index.html must link the external stylesheet", /<link\s+[^>]*href=["']styles\.css["']/i);
requireMatch("index.html must link the external script", /<script\s+[^>]*src=["']script\.js["']/i);
requireMatch("index.html must link the inventory demo", /href=["']inventory-demo\/index\.html["']/i);
requireMatch("LinkedIn link must use the Vikas Pulapally profile", /https:\/\/www\.linkedin\.com\/in\/vikas-pulapally\//i);
requireMatch("GitHub link must use the Vikas Pulapally profile", /https:\/\/github\.com\/Vikaspulapally/i);
requireMatch("Email link must be actionable", /href=["']mailto:[^"']+["']/i);
requireMatch("Phone link must be actionable", /href=["']tel:[^"']+["']/i);

for (const sectionId of ["about", "skills", "experience", "projects", "contact"]) {
  requireMatch(`Missing #${sectionId} section`, new RegExp(`<section[^>]+id=["']${sectionId}["']`, "i"));
}

const demoPath = new URL("./inventory-demo/index.html", import.meta.url);
const demoHtml = await readFile(demoPath, "utf8");
for (const [description, pattern] of [
  ["inventory demo must include a product inventory view", /id=["']view-inventory["']/i],
  ["inventory demo must include an in-app checkout view", /id=["']view-checkout["']/i],
  ["inventory demo must include a complete-sale action", /id=["']complete-sale["']/i],
  ["inventory demo must include recipe configuration", /id=["']recipe-form["']/i],
  ["inventory demo must include count scheduling", /id=["']schedule-form["']/i],
  ["inventory demo must include reports", /id=["']view-reports["']/i],
  ["inventory demo must include its external stylesheet", /href=["']styles\.css["']/i],
  ["inventory demo must include its external script", /src=["']script\.js["']/i]
]) {
  if (!pattern.test(demoHtml)) {
    failures.push(description);
  }
}

if (/href=["']#[ "']/.test(html) || />\s*<a[^>]+href=["']#[^"']*["'][^>]*>\s*</i.test(html)) {
  failures.push("No placeholder href=\"#\" links may remain");
}

if (failures.length > 0) {
  console.error("HTML/accessibility validation failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log("HTML/accessibility validation passed.");
