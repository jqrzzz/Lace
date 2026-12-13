import { fabrics, fields, labels, pendantFinishes, unit, type Collection, type Run, type Trial } from "@/lib/lace/sourcing";

// The owner file includes costs. The request for a maker deliberately omits
// target prices, budgets and margin figures, and never contacts anyone.
export function trialCSV(collection: Collection, trial: Trial, run: Run) {
  const usd = (cents: number | null) => cents === null ? "" : (cents / 100).toFixed(2);
  const rows = [
    ["Sourcing estimate only", collection, "USD"],
    ["Fabric", fabrics[trial.fabric].name],
    ["Proposed 19 mm rosette pendant", trial.pendant && pendantFinishes[trial.pendant]],
    ["Check the finish and lot price against a written supplier quote"],
    ...fields.map(key => [labels[key], trial[key], unit(key, trial.fabric)]),
    ["Lace ordered", run.laceCount, fabrics[trial.fabric].unit],
    ["Pendants ordered", run.tabCount],
    ["Lace for run", usd(run.fabric)], ["Pendants for run", usd(run.tabs)],
    ["Embroidery for run", usd(run.stitching)], ["Landed materials for run", usd(run.landed)],
    ["Finishing for run", usd(run.labor)], ["Landed per veil", usd(run.costs.supply_cents)],
    ["Labor per veil", usd(run.costs.labor_cents)], ["Shipping collected", usd(run.sale.shipping)],
    ["Card fee", usd(run.sale.fee)], ["Contribution per order", usd(run.sale.contribution)],
    ["Contribution margin", (run.sale.margin * 100).toFixed(2), "%"],
    ["Suggested retail with free shipping", usd(run.sale.recommended)],
    ["Matched gifts for run", usd(run.v.gift * run.v.units)],
    ["Upfront including packaging", usd(run.upfront)],
    ["Cash per sale after gift, postage and fees", usd(run.perSale)],
    ["Orders to recover outlay", run.recoverAt ?? "Beyond run"],
    ["Cash after selling the run", usd(run.sellout)],
  ];
  return rows.map(row => row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(",")).join("\r\n");
}

export function quoteRequest(collection: Collection, trial: Trial, run: Run) {
  return [
    "Lace by La Luz · Request for estimate only",
    "",
    "Please quote a sample and a run of " + run.v.units + " medium-length chalinas for the " + collection + " collection in one color.",
    "The lace should rest on the shoulders, with the tips near the collarbone and the back reaching the tops of the shoulder blades.",
    "Trial cut of " + run.v.across + " in across by " + run.v.length + " in along the fabric, including finishing allowance. Please confirm dimensions for this fit.",
    "Allow " + run.laceCount + " " + fabrics[trial.fabric].unit + " units with " + run.v.width + " in usable width. Please verify yield and edge matching.",
    "Please sample a round 19 mm pendant engraved with our rosette. " +
      (trial.pendant ? "Requested finish · " + pendantFinishes[trial.pendant] + "." : "Please confirm the finish before sampling."),
    "Stitch through two small, smooth eyelets so the pendant lies flat against a reinforced lace hem. Keep the reverse soft.",
    "Confirm base metal, plating, thickness, weight in grams and skin-contact test results. Please quote tooling, engraving, finish, lot minimum and attachment separately.",
    collection === "traveler" ? "Embroider only the small motif along the curve of the lace. Keep the fabric free of text. Please provide a close-up of the stitching and quote digitizing separately for each design." : "",
    "",
    "Please confirm the composition, origin, sample fee, minimums, price breaks, time to delivery, currency, freight, duties and quote expiry.",
    "Please list cutting, finishing and trims separately. Include results for pull, snag, wash and dye or metal transfer tests if available.",
  ].join("\n");
}

export function download(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime + ";charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
