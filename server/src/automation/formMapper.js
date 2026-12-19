export function mapProfileToFormFields(profile = {}) {
  const fullName = (profile.fullName || "").trim();
  const nameParts = fullName.split(/\s+/).filter(Boolean);

  return {
    fullName,
    firstName: nameParts[0] || "",
    lastName: nameParts.slice(1).join(" ") || "",
    email: (profile.email || "").trim(),
    phone: (profile.phone || "").trim(),
    location: (profile.location || "").trim(),
    skillsSummary: (profile.skills || []).slice(0, 12).join(", "),
  };
}
