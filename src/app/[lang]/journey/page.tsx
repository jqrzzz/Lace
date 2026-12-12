import Link from "@/components/StoreLink";
import GlobeMap from "@/components/journey/GlobeMap";
import { GIFTED_COMMUNITIES } from "@/lib/gifted";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { EDITIONS } from "@/lib/traveler";
import Artwork from "../story/Artwork";
import s from "../story/Editorial.module.css";
import j from "./Journey.module.css";

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/journey",
    es ? "El viaje de un velo de encaje" : "The Journey of a Lace Veil",
    es
      ? "Sigue el recorrido del encaje desde Bali hasta nuestro taller en Guadalajara. Explora en el mapa cómo podría llegar un velo donado a una congregación."
      : "Follow our lace from Bali to Guadalajara, where each church veil is finished by hand. Explore an illustrated map of how a donated veil could reach a congregation.",
    undefined, lang,
  );
}

// Only city centers and illustrative stories belong on this public map.
// Keep sample counts, dates and congregation names out of its client payload.
const examples = [
  {
    id: "mx-gdl", longitude: -103.35, latitude: 20.67,
    en: "A congregation near the workshop could share veils with sisters gathering for a centennial prayer service.",
    es: "Una congregación cerca del taller podría compartir velos con las hermanas que se reúnan para orar por el centenario.",
  },
  {
    id: "sv-ss", longitude: -89.2, latitude: 13.7,
    en: "A church could welcome newly baptized sisters with a veil of their own.",
    es: "Una iglesia podría dar la bienvenida a las hermanas recién bautizadas con un velo para cada una.",
  },
  {
    id: "co-bog", longitude: -74.1, latitude: 4.7,
    en: "After worship, local leaders might ask older members of the congregation who needs a veil.",
    es: "Después del culto, los encargados de la iglesia podrían preguntar a las hermanas mayores quién necesita un velo.",
  },
  {
    id: "pe-lim", longitude: -77.04, latitude: -12.05,
    en: "Sisters who have been borrowing veils for worship could take one home for the first time.",
    es: "Las hermanas que han pedido prestado un velo para orar podrían llevarse uno propio a casa por primera vez.",
  },
  {
    id: "ke-nai", longitude: 36.82, latitude: -1.29, countryEs: "Kenia",
    en: "As a congregation grows, a church leader could request veils to share with new members.",
    es: "Al crecer la congregación, el encargado podría pedir velos para compartir con las hermanas que se van integrando.",
  },
  {
    id: "ng-lag", longitude: 3.4, latitude: 6.46,
    en: "In the weeks before a church anniversary, a congregation might bring together sisters who need veils for the service.",
    es: "Antes del aniversario de la iglesia, la congregación podría reunir a las hermanas que necesiten un velo para la celebración.",
  },
  {
    id: "za-joh", longitude: 28.05, latitude: -26.2, cityEs: "Johannesburgo", countryEs: "Sudáfrica",
    en: "A young congregation could offer veils to women preparing to attend their first communion service.",
    es: "Una congregación nueva podría ofrecer velos a las mujeres que se preparan para participar por primera vez en la Santa Cena.",
  },
  {
    id: "ph-man", longitude: 120.98, latitude: 14.6, countryEs: "Filipinas",
    en: "Members returning home from a visit abroad could carry veils to share with their congregation.",
    es: "Al volver de un viaje al extranjero, algunos miembros de la iglesia podrían llevar velos para compartir con su congregación.",
  },
  {
    id: "in-che", longitude: 80.27, latitude: 13.08,
    en: "After morning prayer, a local leader might meet with sisters individually to share the veils.",
    es: "Después de la oración de la mañana, el encargado podría reunirse con cada hermana para entregarle su velo.",
  },
];

export default async function JourneyPage({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  const cities = examples.map(({ id, longitude, latitude, cityEs, countryEs }) => {
    const community = GIFTED_COMMUNITIES.find((entry) => entry.id === id);
    if (!community) throw new Error("Unknown city in the Journey map");
    const city = es && cityEs ? cityEs : community.city;
    const country = es && countryEs ? countryEs : community.country;
    return { id, longitude, latitude, city, country };
  });

  return (
    <>
      <header className={j.cover}>
        <div>
          <p className={s.eyebrow}>{es ? "De Bali a Guadalajara" : "From Bali to Guadalajara"}</p>
          <h1>{es ? <>El viaje de <em>una chalina</em></> : <>The journey of <em>a chalina</em></>}</h1>
          <p className={s.lead}>
            {es
              ? "Elegimos el encaje en Bali, Indonesia. En Guadalajara, México, damos las últimas puntadas a mano. Por cada chalina que vendemos, apartamos otra para una hermana."
              : "We select lace in Bali, Indonesia. In Guadalajara, México, we finish each veil by hand. For every chalina sold, we set one aside for a sister."}
          </p>
          <a className={s.link} href="#map">{es ? "Explora el mapa ilustrativo" : "Explore the example map"}</a>
        </div>
        <Artwork name="lace" es={es} preload caption={es ? "El encaje de Bali" : "The lace from Bali"} />
        <Artwork name="courtyard" es={es} preload caption={es ? "La luz de Guadalajara" : "The light in Guadalajara"} />
      </header>

      <div className={s.page}>
        <section id="map" className={s.ruled}>
          <div className={j.intro}>
            <h2>{es ? <>¿Hasta dónde <em>podría llegar un regalo?</em></> : <>Where a gift <em>could go</em></>}</h2>
            <div>
              <p className={s.copy}>
                {es
                  ? "Elige un destino de ejemplo. El mapa y las historias muestran situaciones imaginarias. No representan entregas confirmadas."
                  : "Explore an example destination. The map and stories below are illustrations. They don’t represent confirmed deliveries."}
              </p>
              <div className={j.links}>
                <Link href="/journal/bali-to-guadalajara" className={s.link}>{es ? "Conoce el taller" : "Inside the workshop"}</Link>
                <Link href="/impact" className={s.link}>{es ? "Informe de entregas" : "Giving report"}</Link>
                <Link href="/mission" className={s.link}>{es ? "Cómo regalamos velos" : "How giving works"}</Link>
              </div>
            </div>
          </div>
          <div data-nosnippet="">
            <GlobeMap cities={cities} />
            <div className={j.stories}>
              {cities.map(({ id, city, country }, index) => {
                const design = EDITIONS.find((entry) => entry.communityId === id);
                return (
                  <article key={id} id={id} tabIndex={-1}>
                    <p className={s.eyebrow}>{es ? "Ejemplo" : "Example"} · {country}</p>
                    <h3>{city}</h3>
                    <p className={s.copy}>{examples[index][lang]}</p>
                    {design && (
                      <Link className={s.link} href={design.href}>
                        {es ? <>Ver el diseño del velo {city}</> : <>Preview the {city} veil</>}
                      </Link>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className={s.centered + " " + s.ruled}>
          <p className={s.eyebrow}>{es ? "Colección Viajera" : "The Traveler Collection"}</p>
          <h2>{es ? <>¿Qué detalle te recuerda <em>a tu hogar?</em></> : <>What detail says <em>home to you?</em></>}</h2>
          <p className={s.lead}>
            {es
              ? "El sol de la mañana en Guadalajara inspiró un pequeño bordado en la orilla de un velo. Cuéntanos sobre una flor, la silueta de tu ciudad o un detalle que veas camino a la iglesia."
              : "The morning sun in Guadalajara inspired a tiny motif at the edge of a veil. Tell us about a flower, a skyline or a detail you notice on your walk to church."}
          </p>
          <div className={s.actions}>
            <Link href="/traveler/contribute" className="studio-button">{es ? "Sugiere una iglesia" : "Suggest a church"}</Link>
            <Link href="/traveler" className={s.link}>{es ? "Explora la Colección Viajera" : "Explore the Traveler Collection"}</Link>
          </div>
        </section>
      </div>
    </>
  );
}
