const TECH_SKILLS = [
  "JavaScript",
  "TypeScript",
  "Python",
  "Java",
  "Go",
  "C++",
  "SQL",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "React",
  "Next.js",
  "Node.js",
  "Express",
  "Docker",
  "Kubernetes",
  "AWS",
  "Azure",
  "GCP",
  "GraphQL",
  "REST",
  "Git",
  "Linux",
  "Tailwind",
  "Machine Learning",
  "Data Analysis",
];

export function stripHtml(html = "") {
  return String(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractSkillsFromText(text = "") {
  const lower = text.toLowerCase();
  return TECH_SKILLS.filter((skill) => {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(lower);
  });
}

export function parseLocation(rawLocation = "") {
  const text = String(rawLocation || "").trim();
  const remote = /\bremote\b/i.test(text);
  const parts = text.split(",").map((p) => p.trim()).filter(Boolean);
  return {
    city: parts[0] || "",
    country: parts[1] || "",
    remote,
  };
}

export function extractExperienceRange(text = "") {
  const match = text.match(/(\d+)\s*[-–to]+\s*(\d+)\s*\+?\s*years?/i);
  if (match) {
    return { min: Number(match[1]), max: Number(match[2]) };
  }
  const single = text.match(/(\d+)\+\s*years?/i);
  if (single) {
    return { min: Number(single[1]), max: null };
  }
  return { min: null, max: null };
}
