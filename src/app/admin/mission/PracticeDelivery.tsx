"use client";

import { useState } from "react";
import ReviewDelivery from "./ReviewDelivery";

interface Recipient {
  id: string;
  city: string;
  country: string;
  community: string;
  example?: { latitude: number; longitude: number };
}

// Disconnected walkthrough. Nothing is written, counted or added to the map.
export default function PracticeDelivery({ recipients }: { recipients: Recipient[] }) {
  const [id, setId] = useState("");
  const [stage, setStage] = useState(0);
  const recipient = recipients.find(item => item.id === id);
  const action = "text-sm text-white bg-[#682839] px-4 py-3 rounded-lg disabled:opacity-65";
  return (
    <div className="bg-paper border border-border rounded-xl p-5 mb-4">
      <h3 className="text-xl">Practice a shipment · 2 sample veils</h3>
      <p className="text-sm text-warm-gray mt-1 mb-4">Learn the process without changing totals or contacting a customer.</p>
      {stage === 0 ? (
        <div className="flex gap-3 flex-wrap">
          <select aria-label="Sample community" value={id} onChange={event => setId(event.target.value)}
            className="min-w-0 max-w-full border border-border rounded-lg bg-paper p-2 text-sm">
            <option value="">Choose a community</option>
            {recipients.map(item => <option key={item.id} value={item.id}>{item.community} · {item.city}</option>)}
          </select>
          <button className={action} disabled={!recipient} onClick={() => setStage(1)}>Assign gift</button>
        </div>
      ) : recipient && (
        <>
          <p role="status" className="text-sm text-burgundy">{["", "Assigned", "Shipped", "Delivered"][stage]} · {recipient.city}, {recipient.country}</p>
          <div className="flex gap-4 flex-wrap mt-3">
            {stage < 3 && <button className={action} onClick={() => setStage(stage + 1)}>
              {stage === 1 ? "Mark shipped" : "Mark delivered"}
            </button>}
            <button className="py-2 text-sm underline underline-offset-4 text-burgundy" onClick={() => { setStage(0); setId(""); }}>Start over</button>
          </div>
          {stage === 3 && <ReviewDelivery id="sample" initial={null} demo quantity={2}
            city={recipient.city} country={recipient.country} example={recipient.example} />}
        </>
      )}
    </div>
  );
}
