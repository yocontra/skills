# Global distribution and regional rules

Enable worldwide distribution by default unless you have a deliberate business reason to
hold a country back (server reach, publisher rights, or legal counsel). Major stores handle
most regional compliance for you.

## Stores enforce regional gates automatically

You do not need to manually block every regulated country out of fear of shipping without
a local license:

- **The App Store, Google Play, Steam, and Xbox withhold distribution automatically** in
  any territory where a required local license, game registration number, trader
  declaration, or age-rating certificate is missing. They will not sell your game in a
  country whose filing you have not supplied.
- **Exact block reasons come back in the console and API.** On App Store Connect, query
  `appAvailabilityV2` via API for per-territory `contentStatuses` such as
  `MISSING_GRN`. On Play and Steam, inspect UI-only territory holds via harness browser
  ([browser automation ladder](browser-automation.md)).
- **Taxes and trade sanctions are handled for you.** As merchant of record, these stores
  collect and remit VAT/GST in most markets and enforce sanctioned-region blocks
  automatically.

Treat worldwide availability as the default, read back each store's live per-territory
status, and invest in a local publisher or government filing only when a specific market
justifies the cost.

## Regulated markets to know

| Market | What the store enforces and what you need |
|---|---|
| **China (mainland)** | Paid games and games with IAP require an NPPA Game Registration Number (`GRN` / ISBN) and ICP filing, which practically requires a local entity or publisher. Apple withholds sales automatically (`MISSING_GRN`) until supplied. Google Play does not operate in mainland China (Android goes through local stores via a publisher). Steam Global remains accessible without a local license (Steam China requires a local ISBN). Localized China launches must also meet content rules (gore, skeletons, gambling) and youth play-time / real-name rules. |
| **South Korea** | Self-classification questionnaires cover most games automatically. Answering "Frequent/Intense" simulated gambling, casino themes, or 18+ content requires a `GRAC` rating certificate; without one, stores withhold Korea automatically. Disclose paid random-item and loot-box odds clearly, as required by law. |
| **Vietnam** | Commercial games require a local game license through a Vietnamese entity or publisher. Apple and Google withhold distribution in Vietnam automatically until the license is filed. |
| **European Union (EEA) and UK** | Under the EU Digital Services Act (`DSA`), fill trader status forms on Apple and Google via harness browser (owner confirms legal trader status and public contact details). GDPR and ePrivacy require regional consent (`UMP`/CMP) before personalized ads or tracking; the UK Children's Code restricts profiling and nudges for under-18s. Belgium and the Netherlands restrict paid random-item loot boxes (especially tradeable items). |
| **Germany (PC/Steam and consoles)** | Steam hides unrated games in Germany automatically. Complete Steam's built-in age-rating questionnaire in Steamworks via harness browser (or supply a `USK` rating) before launch. |
| **Japan** | Complete gacha ("kompu gacha", requiring a full set of random paid pulls to unlock a prize) is illegal. Disclose exact drop odds and avoid misleading limited-time claims. |
| **Australia** | `ACB` ratings flow through IARC on most digital stores. Simulated gambling and paid loot boxes trigger mandatory minimum age ratings (`M` or `R18+`). |
| **Brazil** | `ClassInd` ratings flow automatically through IARC and Apple's questionnaire. Purchasing-power pricing (`PPP`) makes a large difference in conversion. |
| **Morocco and strict contest markets** | Morocco blocks apps whose App Store questionnaire declares contests or gambling. Other strict markets filter automatically from your age-rating answers. |

## Practical operating rules

- **Answer age-rating questionnaires carefully once.** One mistaken "Frequent/Intense"
  simulated-gambling or contests answer silently drops South Korea, Morocco, or
  Australia. Inspect live territory availability right after saving any questionnaire.
- **App Store Connect API detail.** `availableInNewTerritories` can only be set when
  availability is first created. Afterwards, toggle individual countries with
  `PATCH /v1/territoryAvailabilities/{id}` and inspect `contentStatuses` for automatic
  regulatory holds.
- **Verify the storefront before spending locally.** Never spend paid UA or localization
  budget on a regulated market until its live listing is verified active in that country.
- **Confirm current rules before filing.** National licensing, loot-box, and trader rules
  change often; read the latest text in each store's portal via harness browser before
  asking the owner to sign a local publisher deal or submit a filing.
