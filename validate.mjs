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
requireMatch("LinkedIn link must use the Vikas Pulapally profile", /https:\/\/www\.linkedin\.com\/in\/vikas-pulapally\//i);
requireMatch("GitHub link must use the Vikas Pulapally profile", /https:\/\/github\.com\/Vikaspulapally/i);
requireMatch("Email link must be actionable", /href=["']mailto:[^"']+["']/i);
requireMatch("Phone link must be actionable", /href=["']tel:[^"']+["']/i);

for (const sectionId of ["about", "skills", "experience", "projects", "contact"]) {
  requireMatch(`Missing #${sectionId} section`, new RegExp(`<section[^>]+id=["']${sectionId}["']`, "i"));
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
