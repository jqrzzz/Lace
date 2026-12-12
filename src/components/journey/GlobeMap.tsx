"use client";

import { useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import s from "./GlobeMap.module.css";

type City = {
  id: string;
  city: string;
  country: string;
  longitude: number;
  latitude: number;
};

// A small equirectangular map in degrees, from 80°N to 60°S. Coastlines are
// simplified by hand so the map needs no tiles, geocoding or tracking service.
const land = [
  // North America, Greenland and the Caribbean
  "M-168 66 -161 70 -144 70 -132 69 -123 70 -110 68 -101 68 -94 72 -88 69 -87 65 -95 61 -93 56 -84 55 -80 51 -77 54 -79 60 -72 62 -66 58 -60 54 -56 52 -63 49 -69 48 -64 46 -60 46 -65 43 -71 42 -73 41 -76 36 -80 32 -80 25 -83 27 -84 30 -90 29 -94 30 -98 26 -97 22 -95 18 -91 19 -90 22 -87 21 -88 16 -84 16 -83 10 -78 9 -78 7 -83 8 -87 13 -91 14 -95 16 -101 17 -105 20 -109 25 -113 30 -115 31 -110 23 -113 24 -118 33 -122 37 -124 42 -124 49 -130 54 -136 58 -146 61 -151 60 -159 56 -166 54 -157 60 -166 61 -161 65 Z",
  "M-84 72 -77 74 -67 71 -63 65 -68 63 -76 69 -81 68 Z M-122 74 -110 76 -102 73 -110 71 Z M-104 76 -96 79 -81 76 -95 73 Z M-70 79 -50 80 -19 79 -23 71 -35 66 -43 60 -50 62 -55 70 -61 76 Z",
  "M-85 22 -80 23 -74 20 -78 20 Z M-74 19 -69 20 -68 18 -73 18 Z",
  // South America
  "M-79 8 -75 11 -71 12 -67 10 -61 10 -54 5 -51 4 -50 0 -45 0 -35 -6 -39 -16 -41 -22 -48 -25 -51 -32 -57 -36 -56 -38 -64 -41 -66 -48 -62 -54 -69 -55 -75 -51 -74 -43 -72 -37 -71 -30 -70 -19 -76 -15 -81 -6 -80 -1 -77 3 Z",
  // Europe and Asia
  "M-9 36 -9 43 -2 43 -1 47 -5 49 1 50 7 54 9 58 12 54 14 55 20 55 24 60 30 60 23 62 20 66 14 56 6 58 5 62 12 66 24 71 33 70 41 67 35 65 42 64 49 68 61 69 68 72 75 67 81 73 103 77 115 73 127 73 143 71 160 70 170 66 179 66 171 62 161 60 157 51 155 56 157 61 143 59 139 54 140 50 132 43 129 41 130 36 127 35 124 40 118 39 122 36 120 34 122 30 118 24 109 21 106 21 109 16 109 11 105 9 102 13 100 13 104 2 101 3 98 9 98 16 95 16 91 22 87 21 82 16 80 9 77 8 74 15 72 21 68 24 60 25 56 27 51 28 48 30 51 25 56 26 59 23 55 18 44 13 40 20 35 29 36 35 30 36 26 40 31 42 40 41 37 45 32 46 28 43 23 40 23 36 18 42 14 45 16 41 15 38 12 43 7 44 3 42 -1 38 Z",
  "M-6 58 -3 59 1 52 -5 50 -3 54 Z M-10 55 -6 54 -7 51 -10 52 Z M-24 66 -15 67 -14 64 -22 63 Z",
  // Africa and Madagascar
  "M-6 36 1 36 10 37 12 33 20 31 24 32 31 31 35 29 34 24 43 12 51 12 48 5 42 -1 40 -10 35 -18 35 -23 29 -31 20 -35 17 -32 12 -19 13 -12 9 -4 10 4 4 6 -5 5 -12 8 -17 15 -17 21 -13 26 -9 29 Z",
  "M49 -12 51 -16 46 -25 44 -22 45 -16 Z",
  // Pacific islands, Australia and New Zealand
  "M131 31 139 36 141 42 142 36 136 33 Z M140 43 143 46 146 43 Z M120 18 122 18 123 12 120 14 Z M123 10 126 9 126 6 122 7 Z",
  "M96 6 102 2 106 -6 102 -5 Z M106 -6 114 -8 111 -9 105 -8 Z M109 1 117 7 119 1 116 -4 111 -3 Z M130 -1 140 -3 150 -7 148 -10 138 -6 133 -5 Z",
  "M113 -23 121 -18 125 -14 131 -12 136 -13 137 -17 141 -17 143 -10 148 -18 153 -26 151 -34 146 -39 139 -36 133 -32 126 -33 116 -35 Z",
  "M145 -40 149 -41 147 -44 Z M174 -34 178 -38 175 -41 173 -39 Z M173 -41 174 -43 168 -47 166 -46 Z",
].join(" ");

export default function GlobeMap({ cities }: { cities: City[] }) {
  const es = useLocale() === "es";
  const [selectedId, setSelectedId] = useState("ke-nai");
  const active = cities.find(({ id }) => id === selectedId) ?? cities[0];
  const workshop = cities.find(({ id }) => id === "mx-gdl");
  if (!workshop || !active) return null;

  // The arc illustrates a connection, not a shipment route.
  const midpoint = (workshop.longitude + active.longitude) / 2;
  const height = workshop.latitude + Math.min(45, Math.abs(workshop.longitude - active.longitude) * .4);

  return (
    <div className={s.atlas}>
      <div className={s.map}>
        <svg viewBox="0 0 360 140" aria-hidden="true">
          <g transform="translate(180 80) scale(1 -1)">
            <path className={s.land} d={land} />
            {active.id !== workshop.id && (
              <path key={active.id} className={s.arc} pathLength="100"
                d={`M${workshop.longitude} ${workshop.latitude} Q${midpoint} ${height} ${active.longitude} ${active.latitude}`}
              />
            )}
            {cities.map(({ id, longitude, latitude }) => (
              <circle
                key={id}
                className={s.dot}
                cx={longitude}
                cy={latitude}
                r={active.id === id ? 4 : 2}
              />
            ))}
          </g>
        </svg>
        {cities.map((city) => (
          <button
            key={city.id}
            type="button"
            className={s.pin}
            style={{
              left: (city.longitude + 180) / 360 * 100 + "%",
              top: (80 - city.latitude) / 140 * 100 + "%",
            }}
            aria-pressed={active.id === city.id}
            aria-label={city.city + ", " + city.country}
            title={city.city + ", " + city.country}
            onClick={() => setSelectedId(city.id)}
          />
        ))}
      </div>

      <div className={s.selection}>
        <label htmlFor="destination">{es ? "Destino de ejemplo" : "Example destination"}</label>
        <select
          id="destination"
          value={active.id}
          onChange={(event) => setSelectedId(event.target.value)}
        >
          {cities.map(({ id, city, country }) => (
            <option key={id} value={id}>{city}, {country}</option>
          ))}
        </select>
        <span aria-live="polite">
          <a href={"#" + active.id}>
            {es ? <>Lee el ejemplo de {active.city}</> : <>Read the {active.city} example</>}
          </a>
        </span>
      </div>
    </div>
  );
}
