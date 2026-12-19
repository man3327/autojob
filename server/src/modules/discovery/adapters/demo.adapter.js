const SAMPLE_JOBS = [
  {
    id: "demo-101",
    title: "Backend Engineer (Node.js & MongoDB)",
    company: "Northstar Labs",
    description:
      "Build scalable REST APIs using Node.js, Express, MongoDB, and Redis. 1-3 years of experience with Docker and AWS is a plus.",
    skills: ["Node.js", "Express", "MongoDB", "Redis", "REST", "Docker", "AWS"],
    location: { city: "Bengaluru", country: "India", remote: true },
    experience: { min: 1, max: 3 },
    employmentType: "full-time",
    applicationUrl: "https://example.com/jobs/demo-101",
  },
  {
    id: "demo-102",
    title: "Full Stack Developer (React + Node.js)",
    company: "Veloce Systems",
    description:
      "Work across React, TypeScript, Node.js, and PostgreSQL to ship customer-facing workflows. 0-2 years experience.",
    skills: ["React", "TypeScript", "Node.js", "PostgreSQL", "Git"],
    location: { city: "Hyderabad", country: "India", remote: false },
    experience: { min: 0, max: 2 },
    employmentType: "full-time",
    applicationUrl: "https://example.com/jobs/demo-102",
  },
  {
    id: "demo-103",
    title: "Frontend Engineer (React)",
    company: "PixelCraft Studio",
    description:
      "Craft accessible dashboards in React, JavaScript, and Tailwind CSS. Collaborate with backend teams on REST APIs.",
    skills: ["React", "JavaScript", "Tailwind", "REST", "Git"],
    location: { city: "Remote", country: "India", remote: true },
    experience: { min: 1, max: 4 },
    employmentType: "full-time",
    applicationUrl: "https://example.com/jobs/demo-103",
  },
  {
    id: "demo-104",
    title: "Python & Data Engineer",
    company: "MetricFlow",
    description:
      "Develop ETL pipelines in Python, SQL, PostgreSQL, and Docker on GCP. 2-5 years experience.",
    skills: ["Python", "SQL", "PostgreSQL", "Docker", "GCP", "Data Analysis"],
    location: { city: "Pune", country: "India", remote: false },
    experience: { min: 2, max: 5 },
    employmentType: "full-time",
    applicationUrl: "https://example.com/jobs/demo-104",
  },
];

export const demoAdapter = {
  sourceName: "demo",
  async fetchJobs() {
    return SAMPLE_JOBS;
  },
  normalizeJob(raw) {
    return {
      source: "demo",
      sourceJobId: String(raw.id),
      title: raw.title,
      company: raw.company,
      description: raw.description,
      skills: raw.skills,
      location: raw.location,
      experience: raw.experience,
      employmentType: raw.employmentType || "full-time",
      applicationUrl: raw.applicationUrl,
      postedAt: new Date(),
      status: "ACTIVE",
    };
  },
};
