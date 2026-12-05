// No dependencies, so the dashboard and the Leads tab can share it cheaply.
/** "+14162040199" → "(416) 204-0199". */
export const formatPhone = (e164: string) => {
  const d = e164.replace(/\D/g, "").slice(-10);
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : e164;
};
