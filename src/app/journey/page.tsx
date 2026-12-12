import Link from "next/link";
import GlobeMap from "@/components/journey/GlobeMap";
import { GIFTED_COMMUNITIES } from "@/lib/gifted";
import { pageMetadata } from "@/lib/seo";
import { EDITIONS } from "@/lib/traveler";
import s from "@/app/story/Editorial.module.css";
import j from "./Journey.module.css";

export const metadata = pageMetadata(
  "/journey",
  "The Journey of a Lace Veil",
  "Follow our lace from Bali to Guadalajara, where each church veil is finished by hand. Explore an illustrated map of how a donated veil could reach a congregation.",
);

// Use city centers for the illustration. Keep the sample counts, dates and
// congregation names out of the public page and the client map payload.
const illustrations = [
  {
    id: "mx-gdl", longitude: -103.35, latitude: 20.67,
    text: "A congregation near the workshop could share veils with sisters gathering for a centennial prayer service.",
  },
  {
    id: "sv-ss", longitude: -89.2, latitude: 13.7,
    text: "A church could welcome newly baptized sisters with a veil of their own.",
  },
  {
    id: "co-bog", longitude: -74.1, latitude: 4.7,
    text: "Ahead of Holy Week, local leaders might ask older members of the congregation who needs a veil.",
  },
  {
    id: "pe-lim", longitude: -77.04, latitude: -12.05,
    text: "Sisters who have been borrowing veils for worship could take one home for the first time.",
  },
  {
    id: "ke-nai", longitude: 36.82, latitude: -1.29,
    text: "As a congregation grows, a church leader could request veils to share with new members.",
  },
  {
    id: "ng-lag", longitude: 3.4, latitude: 6.46,
    text: "In the weeks before a church anniversary, a congregation might bring together sisters who need veils for the service.",
  },
  {
    id: "za-joh", longitude: 28.05, latitude: -26.2,
    text: "A young congregation could offer veils to women preparing to attend their first communion service.",
  },
  {
    id: "ph-man", longitude: 120.98, latitude: 14.6,
    text: "Members returning home from a visit abroad could carry veils to share with their congregation.",
  },
  {
    id: "in-che", longitude: 80.27, latitude: 13.08,
    text: "After morning prayer, a local leader might meet with sisters individually to share the veils.",
  },
].map((example) => {
  const city = GIFTED_COMMUNITIES.find((entry) => entry.id === example.id);
  if (!city) throw new Error("Unknown city in the Journey map");
  return { ...example, city: city.city, country: city.country };
});

export default function JourneyPage() {
  return (
    <div className={s.page}>
      <header className={s.centered}>
        <p className={s.eyebrow}>From Bali to Guadalajara</p>
        <h1>The journey of <em>a veil</em></h1>
        <p className={s.lead}>
          We select our lace in Bali, Indonesia, and finish each veil by hand
          in Guadalajara, México. For every veil sold, we set another aside
          to give through a church community.
        </p>
        <div className={s.actions}>
          <Link href="/journal/bali-to-guadalajara" className={s.link}>Inside the workshop</Link>
          <Link href="/mission" className={s.link}>How giving works</Link>
        </div>
      </header>

      <section className={s.ruled}>
        <div className={j.intro}>
          <h2>Where a gift <em>could go</em></h2>
          <p className={s.copy}>
            Explore an example destination. The map and stories below are
            illustrations. They don’t represent confirmed deliveries.
          </p>
        </div>
        <div data-nosnippet="">
          <GlobeMap cities={illustrations.map(({ id, city, country, longitude, latitude }) => (
            { id, city, country, longitude, latitude }
          ))} />
          <div className={j.stories}>
            {illustrations.map(({ id, city, country, text }) => {
              const design = EDITIONS.find((entry) => entry.communityId === id);
              return (
                <article key={id} id={id} tabIndex={-1}>
                  <p className={s.eyebrow}>Example · {country}</p>
                  <h3>{city}</h3>
                  <p className={s.copy}>{text}</p>
                  {design && (
                    <Link className={s.link} href={design.href}>
                      Preview the {city} veil
                    </Link>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className={s.centered + " " + s.ruled}>
        <p className={s.eyebrow}>The Traveler Collection</p>
        <h2>What detail says <em>home to you?</em></h2>
        <p className={s.lead}>
          The morning sun in Guadalajara inspired a tiny motif at the edge
          of a veil. Tell us about a flower, a skyline or a detail you
          notice on your walk to church.
        </p>
        <div className={s.actions}>
          <Link href="/traveler/contribute" className="studio-button">Suggest a church</Link>
          <Link href="/traveler" className={s.link}>Explore the Traveler Collection</Link>
        </div>
      </section>
    </div>
  );
}
