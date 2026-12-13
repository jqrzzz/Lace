import type { FAQ } from "@/lib/agent/knowledge";

type Question = Pick<(typeof FAQ)[number], "topic" | "q" | "a" | "link">;

export const preguntas: Question[] = [
  {
    topic: "shipping",
    q: "¿A dónde hacen envíos y cuánto cuestan?",
    a: "Por ahora solo enviamos a domicilios en Estados Unidos. El envío estándar cuesta $5.99 USD en pedidos menores de $75 USD y es gratis a partir de $75 USD. Una vez que enviemos tu pedido, calcula de 5 a 7 días hábiles para recibirlo.",
  },
  {
    topic: "shipping",
    q: "¿Puedo devolver mi velo o cambiarlo de color?",
    a: "Si el velo tiene un defecto, sufrió daños en el envío o presenta otro problema de calidad, escribe a hello@lacebylaluz.com dentro de los 14 días siguientes a la entrega. Incluye tu número de pedido y una foto. En ese mismo plazo puedes cambiar un velo sin usar, en su empaque original, por otro color del mismo modelo, sujeto a disponibilidad.",
    link: { href: "/returns", label: "Cambios y devoluciones" },
  },
  {
    topic: "shipping",
    q: "¿Hay velos en preventa?",
    a: "Busca la etiqueta «Preventa» en la tienda y elige uno de los colores disponibles. Los diseños de la Colección Viajera todavía son propuestas.",
    link: { href: "/shop", label: "Ir a la tienda" },
  },
  {
    topic: "shipping",
    q: "¿Puedo enviar un velo como regalo?",
    a: "En tu carrito, elige la opción de regalo y agrega un mensaje. Al pagar, escribe la dirección de la persona que lo recibirá en Estados Unidos.",
    link: { href: "/cart", label: "Ver mi carrito" },
  },
  {
    topic: "fit",
    q: "¿Con qué materiales hacen los velos?",
    a: "Usamos encaje de Bali. En nuestro taller de Guadalajara hacemos a mano los acabados de cada velo.",
    link: { href: "/story", label: "Conoce nuestra historia" },
  },
  {
    topic: "fit",
    q: "¿Cómo elijo un velo?",
    a: "Si buscas un estilo clásico, empieza por Grace o Luz. Rosa y Hermosa llevan detalles florales. El hilo dorado de Esperanza brilla con la luz.",
    link: { href: "/shop", label: "Comparar modelos" },
  },
  {
    topic: "fit",
    q: "¿Qué tallas manejan?",
    a: "Nuestras chalinas son de largo medio y talla única. El encaje descansa sobre los hombros, con las puntas cerca de las clavículas. Por detrás llega a la parte alta de los omóplatos. La caída varía según tu peinado y cómo coloques la orilla. Puedes pedirnos las medidas antes de comprar.",
  },
  {
    topic: "fit",
    q: "¿Qué colores hay disponibles?",
    a: "Elige un modelo en la tienda para ver sus colores y consultar la disponibilidad. Si tienes una petición especial, escríbenos.",
    link: { href: "/shop", label: "Ver colores" },
  },
  {
    topic: "care",
    q: "¿Cómo lavo y guardo mi velo?",
    a: "Lávalo a mano con agua fría y jabón suave. Extiéndelo sobre una toalla limpia para que se seque y guárdalo doblado en su bolsita. Si hace falta, aplica un poco de vapor. Nunca pases la plancha directamente sobre el encaje.",
  },
  {
    topic: "traveler",
    q: "¿Puedo sugerir una iglesia para la Colección Viajera?",
    a: "Sí. Dinos cómo se llama la iglesia y en qué ciudad y país está. Cuéntanos qué detalle te gustaría ver en el encaje o comparte un recuerdo de tu visita. Revisamos cada propuesta en privado y te pediremos permiso por separado antes de publicar tu historia o usar tu diseño.",
    link: { href: "/traveler/contribute", label: "Compartir una idea o un recuerdo" },
  },
  {
    topic: "traveler",
    q: "¿Dónde encuentro los diseños que guardé?",
    a: "Tu pasaporte de la Colección Viajera guarda tus diseños favoritos en este navegador y en este dispositivo. Si borras los datos del sitio, se eliminan. Guardar un diseño no aparta un velo.",
    link: { href: "/traveler/passport", label: "Abrir mi pasaporte" },
  },
  {
    topic: "traveler",
    q: "¿Ya puedo comprar un velo de la Colección Viajera?",
    a: "Aún no. Son cuatro propuestas independientes inspiradas en comunidades de fe. Busca el sol de Guadalajara, el jazmín de Manila, la acacia de Nairobi y las cumbres de Bogotá. Cada diseño combina un motivo bordado con un dije de 19 mm. El nombre de la ciudad aparece en la tarjeta de recuerdo. Estos velos todavía no están a la venta ni en preventa.",
    link: { href: "/traveler", label: "Ver los cuatro diseños" },
  },
  {
    topic: "giving",
    q: "¿Qué significa «compra uno, regala uno»?",
    a: "Por cada velo que compras, apartamos otro para regalárselo a una hermana que lo necesita en otra comunidad de fe.",
    link: { href: "/mission", label: "Conoce nuestra misión" },
  },
  {
    topic: "giving",
    q: "¿Quién recibe los velos que regalan?",
    a: "Trabajamos con las iglesias para llegar a las hermanas que necesitan un velo. Nuestro mapa muestra, con ejemplos, el recorrido de un regalo hasta su comunidad.",
    link: { href: "/journey", label: "Seguir el recorrido" },
  },
  {
    topic: "giving",
    q: "¿Puedo donar velos sin hacer una compra?",
    a: "Cada compra cubre el costo de un velo para regalar. Si quieres apoyar de otra manera, escríbenos.",
    link: { href: "/contact", label: "Contáctanos" },
  },
  {
    topic: "giving",
    q: "¿Qué es la Edición del Centenario?",
    a: "Para celebrar el centenario de La Luz del Mundo, nuestra familia diseñó un velo con un borde de hilo dorado. La propuesta incluye 100 velos, cada uno con una tarjeta numerada a mano que lleva las fechas 1926–2026. Por cada velo que compras, regalamos uno.",
    link: { href: "/centennial", label: "Ver la Edición del Centenario" },
  },
];
