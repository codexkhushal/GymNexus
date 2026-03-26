export const sanitizeNameInput = (value) =>
  value.replace(/[^A-Za-z\s'-]/g, "").replace(/\s{2,}/g, " ");

export const sanitizePhoneInput = (value, maxLength = 10) =>
  value.replace(/\D/g, "").slice(0, maxLength);

export const isValidName = (value) => /^[A-Za-z][A-Za-z\s'-]*$/.test(value.trim());

export const isValidEmail = (value) =>
  /^(?!\.)(?!.*\.\.)[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

export const isValidPhone = (value, length = 10) =>
  new RegExp(`^\\d{${length}}$`).test(value.trim());
