const SECTION_RULES = [
  ["summary", /^(?:professional\s+)?(?:summary|objective|about(?:\s+me)?|profile|career\s+objective)$/i],
  ["skills", /^(?:(?:technical|key|core)\s+)?skills$|^skill\s+set$|^technologies$|^tech\s+stack$/i],
  ["education", /^(?:education|academics|academic\s+background|qualifications?)$/i],
  ["experience", /^(?:(?:work\s+)?experience|professional\s+experience|internships?|employment|work\s+history)$/i],
  ["projects", /^(?:(?:personal|academic)\s+)?projects$/i],
  ["certifications", /^(?:certifications?|certificates?|licenses?)$/i],
];

const DEGREE =
  /\b(b\.?\s?tech|b\.?\s?e\.?|b\.?\s?sc|b\.?\s?com|b\.?\s?a|m\.?\s?tech|m\.?\s?sc|m\.?\s?com|mba|bca|mca|bachelor|master|ph\.?\s?d|diploma|10th|12th|class\s*(x|xii|10|12)|secondary|senior\s+secondary)\b/i;

const DATE_RANGE =
  /((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4})\s*[-–—to]+\s*((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4}|present|current|now)/i;

const ROLE_HINT =
  /\b(intern|engineer|developer|designer|analyst|manager|associate|trainee|consultant|sde|sdet)\b/i;

const CITIES = [
  "bengaluru",
  "bangalore",
  "hyderabad",
  "pune",
  "mumbai",
  "bombay",
  "delhi",
  "new delhi",
  "noida",
  "gurgaon",
  "gurugram",
  "chennai",
  "kolkata",
  "jaipur",
  "ahmedabad",
  "indore",
  "lucknow",
  "kochi",
  "chandigarh",
  "remote",
];

const KNOWN_SKILLS = [
  "JavaScript",
  "TypeScript",
  "Python",
  "Java",
  "C++",
  "C",
  "C#",
  "Go",
  "Rust",
  "PHP",
  "Ruby",
  "Kotlin",
  "Swift",
  "SQL",
  "MySQL",
  "PostgreSQL",
  "MongoDB",
  "Redis",
  "HTML",
  "CSS",
  "React",
  "Next.js",
  "Node.js",
  "Express",
  "Angular",
  "Vue",
  "Django",
  "Flask",
  "Spring",
  "Spring Boot",
  "Git",
  "GitHub",
  "Docker",
  "Kubernetes",
  "AWS",
  "Azure",
  "GCP",
  "Linux",
  "REST",
  "GraphQL",
  "Tailwind",
  "Figma",
  "Excel",
  "Power BI",
  "Tableau",
  "Machine Learning",
  "Deep Learning",
  "NLP",
  "Pandas",
  "NumPy",
  "TensorFlow",
  "PyTorch",
  "Data Analysis",
  "Communication",
  "Problem Solving",
];

function emptyProfile() {
  return {
    fullName: "",
    email: "",
    phone: "",
    location: "",
    summary: "",
    links: { linkedin: "", github: "", portfolio: "" },
    skills: [],
    education: [],
    experience: [],
    projects: [],
    certifications: [],
  };
}

function cleanHeading(line) {
  return line.replace(/^[#*\-•]+\s*/, "").replace(/[:|]+$/g, "").trim();
}

function sectionOf(line) {
  const cleaned = cleanHeading(line);
  if (cleaned.length > 40) return null;
  for (const [name, rule] of SECTION_RULES) {
    if (rule.test(cleaned)) return name;
  }
  return null;
}

function splitSections(lines) {
  const sections = { preamble: [] };
  let current = "preamble";
  for (const line of lines) {
    const next = sectionOf(line);
    if (next) {
      current = next;
      if (!sections[current]) sections[current] = [];
      continue;
    }
    if (!sections[current]) sections[current] = [];
    sections[current].push(line);
  }
  return sections;
}

function firstMatch(text, pattern) {
  return text.match(pattern)?.[0]?.trim() || "";
}

function findLocation(lines) {
  const labeled = lines.find((line) => /^location\s*[:|-]/i.test(line));
  if (labeled) return labeled.replace(/^location\s*[:|-]\s*/i, "").trim();

  for (const line of lines) {
    if (line.length > 60 || line.includes("@") || /^https?:/i.test(line)) continue;
    const lower = line.toLowerCase();
    if (CITIES.some((city) => lower.includes(city))) return line.replace(/\|/g, ",").trim();
  }
  return "";
}

function findName(lines) {
  for (const line of lines) {
    if (line.length < 3 || line.length > 50) continue;
    if (/@|https?:|resume|curriculum|vitae|\bcv\b/i.test(line)) continue;
    if (/\d{5,}/.test(line)) continue;
    if (sectionOf(line)) continue;
    const words = line.split(/\s+/);
    if (words.length < 2 || words.length > 4) continue;
    if (words.every((word) => /^[A-Za-z][A-Za-z.'-]*$/.test(word))) return line;
  }
  return "";
}

function splitList(line) {
  return line
    .replace(/^[•\-*\u2022]\s*/, "")
    .split(/\s*(?:\||,|•|·|;|\/)\s+|\s{2,}/)
    .map((part) => part.trim())
    .filter((part) => part.length > 1 && part.length < 40);
}

function collectSkills(lines, fullText) {
  const found = new Map();
  const add = (value) => {
    const skill = value.replace(/^[•\-*\u2022]\s*/, "").trim();
    if (skill.length < 2 || skill.length > 40) return;
    if (/^(and|with|using|tools)$/i.test(skill)) return;
    const key = skill.toLowerCase();
    if (!found.has(key)) found.set(key, skill);
  };

  const sourceLines = lines.length ? lines : fullText.split(/\r?\n/);
  for (const line of sourceLines) {
    for (const part of splitList(line)) add(part);
  }

  const haystack = (lines.length ? lines.join("\n") : fullText)
    .replace(/https?:\/\/\S+/g, " ")
    .toLowerCase();
  for (const skill of KNOWN_SKILLS) {
    const token = skill.toLowerCase().replace(/[.+]/g, "\\$&");
    const pattern = new RegExp(`(^|[^a-z0-9])${token}([^a-z0-9]|$)`, "i");
    if (pattern.test(haystack)) add(skill);
  }

  return [...found.values()].slice(0, 40);
}

function parseDateRange(line) {
  const match = line.match(DATE_RANGE);
  if (!match) return { startDate: "", endDate: "", rest: line };
  return {
    startDate: match[1],
    endDate: match[2],
    rest: line.replace(match[0], " ").replace(/\s+/g, " ").trim(),
  };
}

function parseEducation(lines) {
  const entries = [];
  let current = null;

  const push = () => {
    if (!current) return;
    entries.push({
      institution: current.institution || "",
      degree: current.degree || "",
      fieldOfStudy: current.fieldOfStudy || "",
      startDate: current.startDate || "",
      endDate: current.endDate || "",
      grade: current.grade || "",
    });
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/^[•\-*\u2022]\s*/, "");
    const grade = line.match(/\b(?:cgpa|gpa|percentage|percent)\b[:\s]*([0-9.]+%?)/i);
    const dates = parseDateRange(line);
    const degreeMatch = line.match(DEGREE);

    if (degreeMatch && current?.degree) {
      push();
      current = null;
    }
    if (!current) current = {};

    if (degreeMatch && !current.degree) {
      current.degree = degreeMatch[0].replace(/\s+/g, "");
      const field = line.match(/\b(?:in|of)\s+([A-Za-z][A-Za-z &/]{2,40})/);
      if (field) current.fieldOfStudy = field[1].replace(/[|,].*$/, "").trim();
    }
    if (dates.startDate) {
      current.startDate = dates.startDate;
      current.endDate = dates.endDate;
    }
    if (grade) current.grade = grade[1];

    const withoutNoise = dates.rest
      .replace(DEGREE, "")
      .replace(/\b(?:cgpa|gpa|percentage|percent)\b[:\s]*[0-9.]+%?/i, "")
      .replace(/\b(?:in|of)\s+[A-Za-z][A-Za-z &/]{2,40}/, "")
      .replace(/[()]/g, " ")
      .replace(/[|—–-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (withoutNoise && !current.institution && withoutNoise.length < 80 && !/^[\d\s./-]+$/.test(withoutNoise)) {
      current.institution = withoutNoise;
    }
  }

  push();
  return entries.filter((entry) => entry.institution || entry.degree || entry.grade);
}

function parseExperience(lines) {
  const entries = [];
  let current = null;

  const push = () => {
    if (!current) return;
    entries.push({
      company: current.company || "",
      role: current.role || "",
      description: (current.description || "").trim(),
      startDate: current.startDate || "",
      endDate: current.endDate || "",
    });
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/^[•\-*\u2022]\s*/, "").trim();
    if (!line) continue;
    const dates = parseDateRange(line);
    const parts = dates.rest.split(/\s*[|—–]\s*|\s+-\s+/).map((part) => part.trim()).filter(Boolean);
    const looksLikeHeader =
      parts.length >= 2 &&
      parts.length <= 3 &&
      line.length < 110 &&
      ROLE_HINT.test(dates.rest);

    if (looksLikeHeader) {
      push();
      const role = parts.find((part) => ROLE_HINT.test(part)) || parts[0];
      const company = parts.find((part) => part !== role) || "";
      current = {
        role,
        company,
        description: "",
        startDate: dates.startDate,
        endDate: dates.endDate,
      };
      continue;
    }

    if (!current) current = { company: "", role: "", description: "", startDate: "", endDate: "" };
    if (dates.startDate && !current.startDate) {
      current.startDate = dates.startDate;
      current.endDate = dates.endDate;
      if (dates.rest && !current.role) current.role = dates.rest;
      continue;
    }
    current.description = current.description ? `${current.description} ${line}` : line;
  }

  push();
  return entries.filter((entry) => entry.company || entry.role || entry.description);
}

function parseProjects(lines) {
  const entries = [];
  let current = null;

  const push = () => {
    if (!current) return;
    entries.push({
      name: current.name || "",
      description: (current.description || "").trim(),
      technologies: current.technologies || [],
    });
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/^[•\-*\u2022]\s*/, "").trim();
    if (!line) continue;
    const techLine = line.match(/^(tech|technologies|stack)\s*[:|-]\s*(.+)$/i);
    const isTitle = line.length <= 50 && !/[.]$/.test(line) && !techLine;

    if (isTitle && (!current || current.description)) {
      push();
      current = { name: line, description: "", technologies: [] };
      continue;
    }
    if (!current) current = { name: "", description: "", technologies: [] };
    if (techLine) {
      current.technologies = splitList(techLine[2]);
      continue;
    }
    current.description = current.description ? `${current.description} ${line}` : line;
  }

  push();
  return entries.filter((entry) => entry.name || entry.description).slice(0, 12);
}

function parseCertifications(lines) {
  return lines
    .map((line) => line.replace(/^[•\-*\u2022]\s*/, "").trim())
    .filter((line) => line.length > 2 && line.length < 120)
    .slice(0, 15);
}

export function parseProfile(text) {
  const warnings = [];
  const profile = emptyProfile();
  const source = String(text || "").replace(/\u0000/g, "");
  const lines = source
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return {
      profile,
      warnings: ["No text was found in the resume."],
    };
  }

  const flat = source.replace(/\s+/g, " ").trim();
  const sections = splitSections(lines);

  profile.email = firstMatch(flat, /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  profile.phone = firstMatch(
    flat,
    /(?:\+91[\s-]?)?[6-9]\d{9}|\+\d{1,3}[\s-]?\d{6,14}/
  );
  profile.links.linkedin = firstMatch(flat, /https?:\/\/(?:www\.)?linkedin\.com\/[^\s)]+/i);
  profile.links.github = firstMatch(flat, /https?:\/\/(?:www\.)?github\.com\/[^\s)]+/i);
  profile.links.portfolio = firstMatch(
    flat,
    /https?:\/\/(?!(?:www\.)?(?:linkedin|github)\.com)[^\s)]+/i
  );
  profile.fullName = findName(sections.preamble.length ? sections.preamble : lines);
  profile.location = findLocation(sections.preamble.length ? sections.preamble : lines);
  profile.summary = (sections.summary || []).join(" ").slice(0, 800);
  profile.skills = collectSkills(sections.skills || [], flat);
  profile.education = parseEducation(sections.education || []);
  profile.experience = parseExperience(sections.experience || []);
  profile.projects = parseProjects(sections.projects || []);
  profile.certifications = parseCertifications(sections.certifications || []);

  if (!profile.fullName) warnings.push("Name was not detected. Type it in before you continue.");
  if (!profile.email) warnings.push("Email was not detected.");
  if (!profile.phone) warnings.push("Phone number was not detected.");
  if (profile.skills.length === 0) warnings.push("No skills were detected. Add the ones you want matched to jobs.");
  if (profile.education.length === 0) warnings.push("Education was not detected.");
  warnings.push("Check every field. This reader can miss or misread lines, and later applications use only what you save.");

  return { profile, warnings };
}

export function sanitizeProfile(input) {
  const source = input && typeof input === "object" ? input : {};
  const text = (value, max) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  const list = (value, maxItems, mapItem) =>
    (Array.isArray(value) ? value : []).slice(0, maxItems).map(mapItem).filter(Boolean);

  const profile = {
    fullName: text(source.fullName, 80),
    email: text(source.email, 120),
    phone: text(source.phone, 30),
    location: text(source.location, 80),
    summary: text(source.summary, 800),
    links: {
      linkedin: text(source.links?.linkedin, 200),
      github: text(source.links?.github, 200),
      portfolio: text(source.links?.portfolio, 200),
    },
    skills: [...new Set(list(source.skills, 40, (item) => text(item, 40)).map((item) => item))].filter(Boolean),
    education: list(source.education, 8, (item) => ({
      institution: text(item?.institution, 120),
      degree: text(item?.degree, 80),
      fieldOfStudy: text(item?.fieldOfStudy, 80),
      startDate: text(item?.startDate, 30),
      endDate: text(item?.endDate, 30),
      grade: text(item?.grade, 30),
    })).filter((item) => Object.values(item).some(Boolean)),
    experience: list(source.experience, 10, (item) => ({
      company: text(item?.company, 120),
      role: text(item?.role, 120),
      description: text(item?.description, 500),
      startDate: text(item?.startDate, 30),
      endDate: text(item?.endDate, 30),
    })).filter((item) => Object.values(item).some(Boolean)),
    projects: list(source.projects, 12, (item) => ({
      name: text(item?.name, 80),
      description: text(item?.description, 400),
      technologies: list(item?.technologies, 12, (tech) => text(tech, 40)),
    })).filter((item) => item.name || item.description),
    certifications: list(source.certifications, 15, (item) => text(item, 120)),
  };

  if (profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) {
    const error = new Error("Enter a valid email or leave it blank.");
    error.code = "INVALID_PROFILE";
    throw error;
  }

  if (!profile.fullName) {
    const error = new Error("Name is required before the profile can be saved.");
    error.code = "INVALID_PROFILE";
    throw error;
  }

  return profile;
}
