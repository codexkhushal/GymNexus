/**
 * WhatsApp Click-to-Chat Utility
 * Generates and opens a wa.me link with a pre-filled message.
 */

export const sendWhatsAppMessage = (phone, message) => {
  if (!phone) {
    alert("No phone number provided for this member.");
    return;
  }

  // 1. Clean the phone number (remove spaces, dashes, parentheses)
  let cleanPhone = phone.replace(/[\s\-()]/g, "");

  // 2. Format for India (Add 91 if it's exactly 10 digits)
  // If your gym is in another country, change '91' to your country code.
  if (cleanPhone.length === 10) {
    cleanPhone = "91" + cleanPhone;
  } else if (cleanPhone.startsWith("+")) {
    // Remove the '+' if they entered it with country code
    cleanPhone = cleanPhone.substring(1);
  }

  // 3. URL-Encode the message so spaces and special characters work in the browser link
  const encodedMessage = encodeURIComponent(message);

  // 4. Construct the official WhatsApp API link
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodedMessage}`;

  // 5. Open in a new tab!
  window.open(whatsappUrl, "_blank");
};
