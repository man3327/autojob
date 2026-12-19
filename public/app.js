const uploadForm = document.querySelector("#upload-form");
const fileInput = document.querySelector("#resume");
const fileLabel = document.querySelector("#file-label");
const readButton = document.querySelector("#read-button");
const saveButton = document.querySelector("#save-button");
const statusNode = document.querySelector("#status");
const warningsNode = document.querySelector("#warnings");
const rawWrap = document.querySelector("#raw-wrap");
const rawText = document.querySelector("#raw-text");
const profileForm = document.querySelector("#profile-form");

const lists = {
  education: document.querySelector("#education"),
  experience: document.querySelector("#experience"),
  projects: document.querySelector("#projects"),
};

fileInput.addEventListener("change", () => {
  fileLabel.textContent = fileInput.files[0]?.name || "Choose a PDF, up to 5 MB";
});

function setStatus(message, kind) {
  statusNode.textContent = message;
  statusNode.className = `status ${kind || ""}`;
}

function field(label, value, name) {
  const wrap = document.createElement("label");
  wrap.textContent = label;
  const input = document.createElement("input");
  input.name = name;
  input.value = value || "";
  wrap.append(input);
  return wrap;
}

function area(label, value, name) {
  const wrap = document.createElement("label");
  wrap.textContent = label;
  const input = document.createElement("textarea");
  input.name = name;
  input.rows = 3;
  input.value = value || "";
  wrap.append(input);
  return wrap;
}

function removeButton(entry) {
  const row = document.createElement("div");
  row.className = "row";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ghost";
  button.textContent = "Remove";
  button.addEventListener("click", () => entry.remove());
  row.append(button);
  return row;
}

function addEducation(item = {}) {
  const entry = document.createElement("div");
  entry.className = "entry";
  entry.append(
    field("Institution", item.institution, "institution"),
    field("Degree", item.degree, "degree"),
    field("Field", item.fieldOfStudy, "fieldOfStudy"),
    field("Start", item.startDate, "startDate"),
    field("End", item.endDate, "endDate"),
    field("Grade", item.grade, "grade"),
    removeButton(entry)
  );
  lists.education.append(entry);
}

function addExperience(item = {}) {
  const entry = document.createElement("div");
  entry.className = "entry";
  entry.append(
    field("Company", item.company, "company"),
    field("Role", item.role, "role"),
    field("Start", item.startDate, "startDate"),
    field("End", item.endDate, "endDate"),
    area("Description", item.description, "description"),
    removeButton(entry)
  );
  lists.experience.append(entry);
}

function addProject(item = {}) {
  const entry = document.createElement("div");
  entry.className = "entry";
  entry.append(
    field("Name", item.name, "name"),
    area("Description", item.description, "description"),
    field("Technologies", (item.technologies || []).join(", "), "technologies"),
    removeButton(entry)
  );
  lists.projects.append(entry);
}

const adders = { education: addEducation, experience: addExperience, projects: addProject };

document.body.addEventListener("click", (event) => {
  const kind = event.target.dataset.add;
  if (kind) adders[kind]();
});

function readEntries(container, fields) {
  return [...container.querySelectorAll(".entry")].map((entry) => {
    const item = {};
    for (const name of fields) {
      const value = entry.querySelector(`[name="${name}"]`).value.trim();
      item[name] = name === "technologies"
        ? value.split(",").map((part) => part.trim()).filter(Boolean)
        : value;
    }
    return item;
  });
}

function fillProfile(profile) {
  const data = profile || {};
  for (const name of ["fullName", "email", "phone", "location", "summary"]) {
    profileForm.elements[name].value = data[name] || "";
  }
  profileForm.elements.linkedin.value = data.links?.linkedin || "";
  profileForm.elements.github.value = data.links?.github || "";
  profileForm.elements.skills.value = (data.skills || []).join(", ");
  profileForm.elements.certifications.value = (data.certifications || []).join("\n");
  lists.education.replaceChildren();
  lists.experience.replaceChildren();
  lists.projects.replaceChildren();
  (data.education?.length ? data.education : [{}]).forEach(addEducation);
  (data.experience?.length ? data.experience : [{}]).forEach(addExperience);
  (data.projects?.length ? data.projects : [{}]).forEach(addProject);
}

function collectProfile() {
  return {
    fullName: profileForm.elements.fullName.value,
    email: profileForm.elements.email.value,
    phone: profileForm.elements.phone.value,
    location: profileForm.elements.location.value,
    summary: profileForm.elements.summary.value,
    links: {
      linkedin: profileForm.elements.linkedin.value,
      github: profileForm.elements.github.value,
      portfolio: "",
    },
    skills: profileForm.elements.skills.value.split(",").map((part) => part.trim()).filter(Boolean),
    education: readEntries(lists.education, ["institution", "degree", "fieldOfStudy", "startDate", "endDate", "grade"]),
    experience: readEntries(lists.experience, ["company", "role", "startDate", "endDate", "description"]),
    projects: readEntries(lists.projects, ["name", "description", "technologies"]),
    certifications: profileForm.elements.certifications.value.split("\n").map((part) => part.trim()).filter(Boolean),
  };
}

function showRecord(record) {
  if (!record) {
    fillProfile(null);
    return;
  }
  fillProfile(record.profile);
  warningsNode.replaceChildren();
  for (const warning of record.warnings || []) {
    const item = document.createElement("li");
    item.textContent = warning;
    warningsNode.append(item);
  }
  if (record.extractedText) {
    rawWrap.hidden = false;
    rawText.textContent = record.extractedText;
  }
  if (record.originalName) fileLabel.textContent = record.originalName;
}

async function readJson(response) {
  const body = await response.json();
  if (!response.ok || body.success === false) {
    throw new Error(body.message || "Request failed.");
  }
  return body;
}

uploadForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!fileInput.files[0]) {
    setStatus("Choose a PDF first.", "bad");
    return;
  }
  const formData = new FormData();
  formData.append("resume", fileInput.files[0]);
  readButton.disabled = true;
  setStatus("Reading resume…");
  try {
    const response = await fetch("/api/resume/upload", { method: "POST", body: formData });
    const body = await readJson(response);
    showRecord(body.data);
    setStatus(body.message, "ok");
  } catch (error) {
    setStatus(error.message, "bad");
  } finally {
    readButton.disabled = false;
  }
});

saveButton.addEventListener("click", async () => {
  saveButton.disabled = true;
  setStatus("Saving profile…");
  try {
    const response = await fetch("/api/resume/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: collectProfile() }),
    });
    const body = await readJson(response);
    showRecord(body.data);
    setStatus(body.message, "ok");
  } catch (error) {
    setStatus(error.message, "bad");
  } finally {
    saveButton.disabled = false;
  }
});

fillProfile(null);
const saved = await fetch("/api/resume").then((response) => response.json()).catch(() => null);
if (saved?.data) {
  showRecord(saved.data);
  setStatus(saved.data.parsingStatus === "CONFIRMED" ? "Saved profile loaded." : "Last read is waiting for your review.", "ok");
}
