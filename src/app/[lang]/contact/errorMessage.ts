import { SUPPORT_EMAIL } from "@/app/api/contact/message";

// The two forms use the same English API. Translate only its known validation
// responses, and keep server details out of the public error message.
const validation = new Map([
  ["Use the church request form and include only the requested details.", "Usa el formulario de solicitudes para iglesias e incluye solo los datos solicitados."],
  ["Include only the church name, city and country. Leave out addresses and contacts.", "Incluye solo el nombre de la iglesia, la ciudad y el país. Omite direcciones y datos de contacto."],
  ["Enter a whole number of veils greater than zero.", "Escribe un número entero de velos mayor que cero."],
  ["We couldn’t save your request. Please try again later.", "No pudimos guardar tu solicitud. Inténtalo más tarde."],
  ["Please fill in the form.", "Completa el formulario."],
  ["Please share your name in up to 120 characters.", "Escribe tu nombre en un máximo de 120 caracteres."],
  ["Please share a valid email address.", "Escribe una dirección de correo válida."],
  ["Please keep the subject to one line of up to 200 characters.", "Escribe el asunto en una sola línea de hasta 200 caracteres."],
  ["Please share a message in up to 5,000 characters.", "Escribe tu mensaje en un máximo de 5,000 caracteres."],
  ["Please add your travel details.", "Agrega los datos de tu viaje."],
  ["Choose a church suggestion or a travel story.", "Elige si quieres proponer una iglesia o contar una historia de viaje."],
  ["Please include the church name, city and country.", "Incluye el nombre de la iglesia, la ciudad y el país."],
  ["Tell us about your idea or trip in up to 1,200 characters.", "Cuéntanos tu idea o tu experiencia de viaje en un máximo de 1,200 caracteres."],
  ["Please confirm that we may review your submission privately.", "Confirma que podemos revisar tu propuesta en privado."],
]);

export function contactErrorEs(error?: string, status?: number): string {
  if (status === 429 || error === "Please wait a few minutes before sending another message.") {
    return "Espera unos minutos antes de enviar otro mensaje.";
  }
  const detail = validation.get(error ?? "");
  if (detail) return detail;
  if (status === 400) return "Revisa los datos del formulario e inténtalo de nuevo.";
  return `No pudimos confirmar que tu mensaje llegó. Escríbenos directamente a ${SUPPORT_EMAIL}.`;
}
