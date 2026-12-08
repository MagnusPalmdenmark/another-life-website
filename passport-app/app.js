/* Another Life Passport — lookup, passport pages, staff login and the factory form. */
(function () {
  "use strict";

  const API = "/.netlify/functions/passport";
  const PUBLIC_HOST = "ID.ANOTHER-LIFE.DK";
  const MODELS = ["The Chair", "The Sun Lounger", "The Bench", "The Lounge Chair", "The Side Table", "The Coffee Table", "The Table", "The High Stool"];
  const CHECK = "ABCDEFGHJKMNPQRSTUVWXYZ";
  const WA = "NTA0MDM1MDM1NA=="; // WhatsApp number, encoded against scrapers
  const LEGS = [1080, 5, 125];   // Jakarta → Bali by road and ferry, usual route (km)
  const TRUCK_PER_TKM = 0.09;    // kg CO2e per tonne-km, typical truck (estimate)

  // On id.another-life.dk the app lives at "/". Elsewhere (previews, main domain) it lives under "/id".
  const BASE = /^\/id(\/|$)/i.test(location.pathname) ? "/id" : "";

  const ICONS = {
    tree: '<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><circle class="f" cx="32" cy="32" r="30"/><path class="l" d="M32 52V27"/><path class="l" d="M32 36c-7 0-12-5-12-11 5 0 12 3 12 11zM32 31c7 0 11-5 11-10-5 0-11 3-11 10z"/><path d="M22 52h20"/></svg>',
    house: '<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><circle class="f" cx="32" cy="32" r="30"/><path d="M12 30l20-14 20 14M18 28h28M20 30v18M44 30v18M28 48V38h8v10M14 48h36"/></svg>',
    bridge: '<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><circle class="f" cx="32" cy="32" r="30"/><path d="M10 32h44M16 32v10M27 32v10M38 32v10M49 32v10M12 32c7-9 33-9 40 0"/><path class="s" d="M10 47c4-3 7-3 11 0s7 3 11 0 7-3 11 0 7 3 11 0"/></svg>',
    boat: '<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><circle class="f" cx="32" cy="32" r="30"/><path d="M14 38h36l-6 8H20zM32 38V16l12 18"/><path class="s" d="M10 50c4-3 7-3 11 0s7 3 11 0 7-3 11 0 7 3 11 0"/></svg>',
    other: '<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><circle class="f" cx="32" cy="32" r="30"/><path d="M16 24h32M16 32h32M16 40h32"/></svg>',
    work: '<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><circle class="f" cx="32" cy="32" r="30"/><path d="M10 44h44v7H10z"/><path d="M24 44v2.5" stroke-width="1.6"/><g transform="translate(1 5.5) rotate(-25 30 30)"><path d="M9 26L37 22v10L9 31z"/><path d="M9 31l1.5 2l1.5 -2l1.5 2l1.5 -2l1.5 2l1.5 -2l1.5 2l1.5 -2l1.5 2l1.5 -2l1.5 2l1.5 -2l1.5 2l1.5 -2l1.5 2l1.5 -2l1.5 2l1.5 -2" stroke-width="1.4"/><path d="M37 20h7a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-7z"/><path d="M40 25h5v7h-5z" stroke-width="1.6"/></g></svg>',
    now: '<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><circle class="f" cx="32" cy="32" r="30"/><path class="l" stroke-width="1.6" d="M21.49 12.54L22.31 13.08L25.02 29.36L24.88 34.64L22.17 51.46L20.95 51.32L20.95 13.22ZM25.42 29.63L38.44 29.63L38.44 32.75L25.42 32.75ZM38.98 29.63L42.78 29.63L42.78 51.46L41.56 51.46L38.85 34.10Z"/><circle cx="22.98" cy="31.36" r="0.33" fill="#1b2b1e" stroke="none"/><circle cx="22.52" cy="32.15" r="0.33" fill="#1b2b1e" stroke="none"/><circle cx="23.44" cy="32.15" r="0.33" fill="#1b2b1e" stroke="none"/><circle cx="40.75" cy="31.36" r="0.33" fill="#1b2b1e" stroke="none"/><circle cx="40.28" cy="32.15" r="0.33" fill="#1b2b1e" stroke="none"/><circle cx="41.21" cy="32.15" r="0.33" fill="#1b2b1e" stroke="none"/></svg>'
  };

  const T = {
    en: {
      // lookup
      lkT: "Find a piece", lkP: "Enter the code under the QR code on your furniture.", lkPh: "e.g. 7K4M-2QXH", lkBtn: "Look up",
      lkFmt: "Codes look like 7K4M-2QXH: 8 letters and numbers.", lkBad: "That code doesn't look right. Check each character.", lkNone: "We have no piece with that code yet.",
      lkErr: "Something went wrong. Try again in a moment.", lkHint: "Want to see an example? Type", staffLink: "Factory / staff login",
      // login
      abT: "All batches", abLink: "All batches", abBig: "See all QR codes", newBig: "Make a new passport", abSearch: "Search code, area or maker", abAllP: "All products", abAllM: "All months",
      abCount: (n, t) => `${n} of ${t} batches`, abPieces: (n) => `${n} pieces in total`, abNone: "No batches match.", abCols: ["Code", "Product", "Status", "Wood", "Area", "Pieces", "Workshop", "Made", "By"],
      tlT: "Test login (preview only)", tlU: "Username", tlP: "Password", tlBtn: "Log in", tlWrong: "Use test / test on the preview.",
      liT: "Staff access", liP: "This page is for the workshop and the Another Life team. Open the personal link you received on WhatsApp to get access.", adminLink: "Admin",
      joining: "Opening your link…", joinUsed: "This link has already been used or has expired. Ask Another Life for a new one.",
      welcome: n => `Welcome, ${n}. This phone now has access.`, loggedAs: n => `Logged in as ${n}`, manage: "Manage people", by: "by",
      adT: "Admin", adKeyP: "Enter the admin key to manage who has access.", adKey: "Admin key", adBtn: "Open admin",
      adWrong: "That key isn't right.", adNotReady: "The admin key hasn't been added in Netlify yet.",
      adAdd: "Add a person", adName: "Name, e.g. Budi, workshop", adCreate: "Create invite link",
      adLinkFor: n => `Personal link for ${n}`, adLinkNote: "Works once, within 7 days. Send it only to this person.",
      adCopy: "Copy link", adCopied: "Copied", adWa: "Send on WhatsApp",
      adWaMsg: (n, l) => `Hi ${n}, this is your personal link to the Another Life Passport. Open it on your work phone: ${l}`,
      adList: "Who has access", adNone: "No one added yet.", stWaiting: "Link sent, not opened yet", stActive: d => `Active since ${d}`, stExpired: "Link expired, send a new one",
      adNew: "New link", adRemove: "Remove", adConfirm: n => `Remove ${n}? Their phone loses access straight away.`, adYes: "Yes, remove", adNo: "Cancel", toFactory: "Go to the factory form",
      // factory
      newBatch: "New batch", q1: "Which product?", q2: "Where did the wood come from? (can be added later)", q3: "Area (if known)", q3ph: "e.g. Central Java",
      q4: "Made by", qN: "How many pieces in this batch?", q5: "Packed weight per piece in kg (if known)", dateLbl: "Date",
      o_house: "Old house", o_bridge: "Bridge", o_boat: "Boat", o_other: "Other",
      create: "Create batch code", creating: "Creating…", engrave: "Engrave this code on every piece",
      same: n => `The same code goes on all ${n} pieces in this batch.`, dl: "Download for engraving (SVG)", next: "Next batch", view: "View passport",
      recent: "Recent batches", none: "No batches yet.", pcs: "pcs", logout: "Log out",
      err_model: "Choose a product.", err_origin: "Choose where the wood came from.", err_qty: "Enter how many pieces (1–999).", err_kg: "Check the weight.",
      err_auth: "You've been logged out. Log in again.", err_other: "Couldn't save. Check the connection and try again.",
      // passport
      passport: "Passport", testBanner: "Test example · not a real piece", look: "You're looking at", h1: "This wood has lived before.",
      lead: (m, o) => `Before it became ${m}, it was ${o}. Before that, it was a teak tree growing for decades. Here is its story.`,
      oPhrase: { house: "part of an old house", bridge: "part of a bridge", boat: "part of a boat", other: "wood that had already been used once" },
      livesK: "Its lives",
      l1k: "Life 1 · decades", l1h: "A teak tree", l1p: "Growing slowly, ring by ring.",
      l2k: "Life 2", l2h: { house: "An old house", bridge: "A bridge", boat: "A boat", other: "Its first use" },
      l2p: { house: "Beams that held up a home for years.", bridge: "Beams that carried people across.", boat: "Planks that went out to sea.", other: "Wood that had already done one job." },
      l3k: "Remade", l3h: "The workshop",
      l3p: (by, n) => `Cut, burned and oiled by hand${by ? ` by ${by}` : ""} in Jakarta, as one of ${n} pieces in this batch. Bolted together so it can come apart again.`,
      l4k: "Life 3 · now", l4h: "Here, with you", l4p: "And when this life ends, it can be repaired, rebuilt or given another one.",
      started: m => `This ${m.replace(/^The /, "")} started as a tree.`,
      s1: "Decades of slow growth.",
      s2: { house: "Held up a home.", bridge: "Carried people across.", boat: "Went out to sea.", other: "Already did one job." },
      s3: (by, d) => `Remade${by ? ` by ${by}` : ""} in Jakarta${d ? `, ${d}` : ""}.`,
      s4: "Ready to be repaired, rebuilt or passed on.",
      beforeK: m => `Before it became ${m}`, seeOn: m => `See ${m} on another-life.dk`,
      qPh: "Photos of the wood before (optional)", qPhHint: "What it was: the house, bridge or boat. Up to 6 photos.",
      phPick: "Take or choose photos", phSel: n => `${n} photo${n === 1 ? "" : "s"} selected`, phUp: (i, n) => `Uploading photo ${i} of ${n}…`,
      phErr: "A photo couldn't be uploaded. Add it again below.", phAdd: "Add photos", phFull: "This batch has 6 photos, the most it can hold.", phRemove: "Remove",
      journeyK: "Its journey", journeyT: "Jakarta to Bali", calcK: "Travel calculator", distK: "Distance", distU: "km by road and ferry",
      co2K: "Transport CO₂", co2U: "kg CO₂e for this piece", madeK: "Made in", madeV: "Jakarta", madeU: "on Java",
      legs: [["Truck", "Across Java"], ["Ferry", "Over the Bali Strait"], ["Truck", "To its new home in Bali"]],
      noteNo: "Distances follow the usual road route.", noteYes: "Estimate, using a typical truck emission factor and the packed weight of this piece.",
      flatK: "Why flat matters", flatT: "Same truck. Far less air.", flat: "Flat-packed", asm: "Assembled",
      flatNote: "Flat-packed, many more pieces fit in each truck, so fewer trips are needed.",
      youK: "What your scan just did", youT: "Now you know where it comes from.",
      c1: "The wood in this piece has already lived one life.", c2: "Its story stays with it, through every repair and every new owner.", c3: "Most furniture can't tell you any of this. This piece can.",
      repair: "Tell us about this piece",
      rpT: "Tell us about this piece", rpP: "Something wrong with it, or is it in a different place than this passport says? Tell us. It takes a minute.",
      rpWhat: "What is it about? Tick all that apply", rpLocation: "It's in a different place than the passport says",
      rpGps: "Add my location", rpGpsOk: "Location added", rpGpsNo: "Couldn't get the location. Type the place instead.", rpNeedPlace: "Tell us where the piece is now, or add your location.", rpLoose: "Loose joint or bolt", rpBroken: "Broken or cracked part", rpSurface: "Worn surface, needs oil", rpMissing: "Missing part", rpOther: "Something else",
      rpPhoto: "Photo (optional)", rpPhotoBtn: "Take or choose a photo", rpPhotoChange: "Change photo",
      rpMsg: "Anything else we should know? (optional)", rpPlace: "Where is the piece now? Place, hotel or restaurant name",
      rpContact: "Your email or phone, if you'd like a reply (optional)", rpSend: "Send report", rpSending: "Sending…",
      rpNeed: "Tick at least one box or add a photo.", rpErr: "Couldn't send. Check the connection and try again.", rpBig: "That photo is too large. Try another one.",
      rpThanks: "Thank you so much for reporting.", rpThanksP: "We've received it and will take a look. It helps this piece keep going, and keeps its story right.", rpBack: "Back to the passport",
      another: "Look up another code", site: "Visit another-life.dk", loading: "Loading…",
      // overview, workshops, drafts
      ovT: "Overview", stB: "Batches", stP: "Pieces", stD: "Waiting for details",
      drT: "Waiting for details", drP: "These codes are made and can be engraved. The workshop still needs to add where the wood came from.",
      drNone: "Nothing waiting. Every batch has its story.", fillIn: "Fill in",
      wsT: "Workshops", wsP: "Each workshop only sees its own wood lots. Add the people who work there.",
      wsAdd: "Add a workshop", wsName: "Workshop name, e.g. Jakarta workshop", wsCreate: "Add workshop",
      wsNone: "No workshops yet. Add one, then add the people who work there.",
      wsSum: (o, u) => `${o} wood lot${o === 1 ? "" : "s"} in stock${u ? ` · ${u} used up` : ""}`,
      wsNoPeople: "No one here yet.", noWs: "Not in a workshop", noWsP: "Sees only the wood lots they added themselves.",
      qWs: "Which workshop?", wsPick: "Workshop", wsNoneOpt: "No workshop", adAddTo: n => `Add a person to ${n}`,
      stDraft: "Draft", stDone: "Complete", stCol: "Status", wsCol: "Workshop", abAllS: "All statuses", abOnlyD: "Drafts only",
      woodLater: "Don't know the wood yet? Leave it empty. The code is saved as a draft, and the wood can be added later.",
      createDraft: "Create code, fill in later",
      draftRes: "Draft. Engrave it now. Until the details are filled in, scanning it shows the general Another Life story.",
      finish: "Fill in the details", toFinish: "To finish", toFinishP: "Codes that are made, but still need the wood details.",
      edT: "Batch details", edSave: "Save", edSaving: "Saving…", edSaved: "Saved.",
      edDone: "Complete. Scanning this code now shows the full story.", edDraft: "Draft. Scanning this code shows the general story until you choose where the wood came from.",
      edPh: "Photos of the wood before", edBack: "Back", edNone: "This batch doesn't exist, or it belongs to another workshop.",
      err_workshop: "That workshop doesn't exist any more.",
      // passport for a draft
      dLead: m => `${m} is made from reclaimed teak: wood that has already lived one life, as part of a house, a bridge or a boat. Before that, it was a teak tree growing for decades.`,
      dS2h: "A house, a bridge or a boat", dS2: "Its first life, before the workshop.", dS3: "Remade by hand in Jakarta.",
      // wood lots
      lotsT: "Wood lots", lotsP: "Every delivery of reclaimed wood gets a lot number. Print the tag and fix it to the stack. When you make plates, pick the lot: every plate then tells that wood's story.",
      lotsLink: "Wood lots", lotNew: "New wood lot", lotNewP: "Register wood when it arrives. You get a number to print and put on the stack.",
      lotSrc: "What was the wood?", lotPlace: "Where it came from: village or town", lotPlacePh: "e.g. Jepara", lotRegion: "Region", lotRegionPh: "e.g. Central Java",
      lotSupplier: "Bought from (internal)", lotArrived: "Arrived", lotVolume: "How much (e.g. 2 m³, 40 beams)", lotGps: "Location of the source (internal, optional)", lotGpsBtn: "Use my location",
      lotNotes: "Notes (internal)", lotName: "Short name on the tag", lotNamePh: "Made automatically, e.g. House · Jepara",
      lotPhotos: "Photos of the wood and where it came from", lotPubPh: "Show these photos on passports", lotCreate: "Create lot and print tag",
      lotOpen: "In stock", lotUsed: "Used up", lotMarkUsed: "Mark as used up", lotMarkOpen: "Back in stock", lotPrint: "Print tag", lotEdit: "Edit",
      lotNone: "No wood lots yet.", lotIn: n => `Linked to ${n} code${n === 1 ? "" : "s"}`, lotBatches: "Furniture made from this lot", lotNoB: "No plates linked yet.",
      lotNotFound: "This lot doesn't exist, or it belongs to another workshop.", lotSaved: "Saved.", lotShowUsed: n => `Show ${n} used-up lot${n === 1 ? "" : "s"}`,
      qLot: "Which wood lot? Read the number on the tag", lotTypePh: "Type lot number, e.g. 2610-48", lotAdd: "Add", lotNo: n => `There is no lot ${n} for this workshop.`,
      byHand: "No lot number? Choose the wood by hand", lotFromTag: "Area comes from the lot.",
      tagTitle: "Print this tag and fix it to the wood stack", tagPrint: "Print", tagBack: "Back to the lot",
      err_lot: "One of the lot numbers doesn't exist for this workshop.", err_lot_workshop: "That lot belongs to another workshop.", err_origin_lot: "Choose what the wood was.",
      plT: "Engraving files", plP: "The steel plate file (100 × 34 mm) for every blank plate, in the current design. Use this after the plate design changes.", plBtn: "Download engraving files for blank plates (ZIP)", plDone: n => `Done. ${n} files.`,
      dlAll: "Download everything (ZIP)", dlAllP: "A copy of all plates, wood lots, older batches and photos, with spreadsheets you can open in Excel. Keep it on your computer or in Google Drive.",
      dlBusy: (i, n) => `Preparing… ${i} of ${n} photos`, dlDone: "Downloaded.", lotsSum: (o, u) => `${o} in stock · ${u} used up`,
      navB: "All furniture", navLots: "Wood", navNew: "New passport", navOv: "Home", navOvS: "Home", navNewS: "New", navBS: "Furniture", navLotsS: "Wood", navOvD: "Summary and team", navNewD: "Code for new furniture", navBD: "Every batch made", navLotsD: "Deliveries in stock", stLots: "Wood lots in stock", newLotBig: "New wood lot",
      // material record (internal)
      matK: "Material record · internal", matP: "Everything known about this wood, kept here so it never depends on an outside page. Never shown on passports.",
      mDescribed: "Material, as described", mSpecies: "Species verified?", mPrevUse: "Previous use", mArea: "Recovery area", mRoute: "Supply route",
      mPurchase: "Purchase status", mDims: "Dimensions (range)", mLimits: "What is not verified / limits",
      mExtT: "Outside record (e.g. supplier passport): title", mExtU: "Link", mExtV: "Version", mExtD: "Issued",
      mSources: "Source documents: one per line, as  title | date (YYYY-MM-DD) | what it supports",
      mPieces: "Piece schedule", mPiecesSum: (n, v) => `${n} piece${n === 1 ? "" : "s"} · ${v} m³ gross`, mPiecesNone: "No pieces recorded yet.",
      mPaste: "Paste or edit the piece list: one piece per line, as  number thickness width length  (mm). Copying rows from Excel or a table works.",
      mCols: ["Piece", "T mm", "W mm", "L mm", "m³"], mShow: "Show all pieces", mSave: "Save material record", mSaved: "Material record saved.",
      mBadLines: n => `${n} line${n === 1 ? "" : "s"} could not be read and ${n === 1 ? "was" : "were"} left out.`,
      docsK: "Documents · internal", docsP: "Scans and files: invoices, village letters, certificates, measurement lists, saved copies of outside records. PDF or image, up to 4 MB each.",
      docsNone: "No documents yet.", docAdd: "Add documents", docNote: "Note for the next upload (optional)", docUp: (i, n) => `Uploading ${i} of ${n}…`,
      docBig: "Too large (over 4 MB). Make the PDF smaller or scan at a lower resolution.", docBadType: "Only PDF or image files.", docOpen: "Open", docDl: "Download",
      // plates: one per piece, linked only to the wood
      pBlankH: "This piece is still being made.", pBlankP: "Its plate is ready, but its story hasn't been written yet. Come back soon.",
      pWaitH: "Almost ready.", pWaitP: "The story of this piece is being checked. Come back in a few days.",
      plCode: "Plate", pLook: "Repurposed teak", pLead: o => `Before it became furniture, it was ${o}. Before that, it was a teak tree growing for decades. Here is its story.`,
      pLeadUnsure: "This piece is made from reclaimed teak: wood that has already lived one life, as part of a house, a bridge or a boat. Before that, it was a teak tree growing for decades.",
      pUnsure: "We don't know for sure which delivery this wood came from, so we don't guess.", and: "and",
      pStarted: "This wood started as a tree.", pBefore: "Before it became furniture", pSee: "See the collection on another-life.dk", pSince: "Since then",
      navLink: "Link a plate", navLinkS: "Link", navLinkD: "Scan a plate, choose the wood", navPl: "All plates", navPlS: "Plates", navPlD: "Every plate made",
      lnT: "Link a plate", lnP: "Fix a blank plate on the back frame of the finished piece. Then scan it with the phone camera, or type the code under the QR code.",
      lnBtn: "Open plate", lnNotPlate: "That isn't a plate code. Plate codes look like 7K4M-2QXH.", lnNone: "There is no plate with that code.",
      st_blank: "Blank", st_linked: "Waiting for approval", st_public: "Public",
      lnQ: "Which wood? Read the lot number on the tag. Choose all that were used.", lnUnsure: "Not sure", lnUnsureP: "Don't guess. The passport will say we don't know.",
      lnPhoto: "Photo of the finished piece (optional)", lnGo: "Link plate", lnSave: "Save change", lnNeed: "Choose a wood lot, or Not sure.",
      lnDone: "Done. Another Life will check it before it goes public.", lnNext: "Link the next plate",
      lnPublic: "This plate is approved and public. Only Another Life can change it.", lnOther: "This plate was already linked by another workshop.",
      lnBlankNote: "Blank: scanning it shows “still being made”.", lnWaitNote: "Waiting for approval: scanning it shows “almost ready”.", lnPubNote: "Public: scanning it shows the full story.",
      plApprove: "Approve and make public", plApproved: "Approved. The passport is public.", plLinkPub: "Link and make public",
      plReset: "Remove link (wrong piece)", plResetQ: "Remove the link? The plate becomes blank again. Its history is kept.", plYes: "Yes, remove",
      plEvent: "Add to its story: a repair, a new part, a move", plEventPh: "e.g. Leg replaced, moved to the pool terrace", plEventBtn: "Add",
      plHist: "History · can be added to, never changed", plMade: "Code made", plWood: "Wood", plWs: "Workshop", plLinkedK: "Linked", plApprovedK: "Approved",
      plsMake: "Make new plates", plsMakeP: "One plate per piece of furniture. Each plate gets its own random code, never used again. Pick the wood lot: all plates in the batch then tell that wood's story straight away.",
      fT: "Engraving files", fP: n => `${n} steel plate${n === 1 ? "" : "s"} for Another Life. One file per plate: every plate has its own code and QR code. Engrave each file on one plate, 1:1, without changes.`,
      fFmt: "File format", fFmts: { dxf: "DXF (most laser software)", eps: "EPS", svg: "SVG" }, fDl: "Download all files (ZIP)", fSpec: "Plate specification (PDF): size, holes, material, thickness",
      fExp: d => `This link works until ${d}.`, fNone: "This link has expired or doesn't exist. Ask Another Life for a new one.",
      shT: "Link for the plate maker", shP: "They open it without logging in and download the files themselves, as DXF, EPS or SVG, with the plate specification. The link works for 90 days.",
      shBtn: "Share link", shSel: n => `Share link for ${n} selected`, shMsg: (n, u) => `Engraving files for ${n} Another Life plates (DXF / EPS / SVG) and the plate specification: ${u}`, shClose: "Close",
      plsSpec: "Plate specification for manufacturers (PDF)", plsSpecP: "Size, holes, material, marking and file format. Send the link to any plate maker: they can open and download it without logging in.", plsSpecDl: "Download", plsSpecMsg: u => `Another Life steel plate specification (PDF): ${u}`, plsLot: "Wood lot", plsLotLater: "Choose later (blank plates)", plsProd: "Product (optional)", plsNoProd: "No product", plsAllProd: "All products", plsAllLots: "All wood", plsNoLot: "No wood yet",
      plsSort: ["Newest first", "Oldest first", "Code", "Product", "Wood lot"], plsSel: n => `${n} selected`, plsSelShown: n => `Select all shown (${n})`,
      plsSetLot: "Change wood lot to…", plsSetProd: "Change product to…", plsToBlank: "No wood (blank again)", plsApply: "Apply", plsEdited: n => `${n} plate${n === 1 ? "" : "s"} changed.`,
      plsEditK: "Edit selected", plsWoodOf: l => `Wood: ${l}`, plsByBatch: "By batch", plsByPlate: "Each plate", plsShow: "Show",
      plsBatchesOf: (n, t) => `${n} of ${t} batches`, plsBatch: (n, when) => `${n} plate${n === 1 ? "" : "s"} · ${when}`, plsBatchZip: "Download engraving files (ZIP)",
      plsList: "Show plates", plsHide: "Hide plates", plsDelBatch: "Delete batch", plsSelAll: "Select all", plsSelNone: "Select none", plsDelSel: n => `Delete ${n} selected`,
      delT: n => `Delete ${n} plate${n === 1 ? "" : "s"}?`, delP: "They move to Deleted plates and can be restored there with the same codes. Until then their QR codes show “not found”. Type DELETE to confirm.",
      delYes: "Delete", delNo: "Cancel", delDone: n => `${n} plate${n === 1 ? "" : "s"} deleted. They can be restored under Deleted plates.`,
      trT: "Deleted plates", trP: "A backup of every deleted plate. Restore puts it back with the same code.", trOpen: n => `Show deleted plates (${n})`,
      trRestore: n => `Restore ${n} selected`, trDone: n => `${n} restored.`, trNone: "No deleted plates.", trWhen: (d, by) => `Deleted ${d}${by ? ` by ${by}` : ""}`,
      plsCount: "How many plates?", plsBtn: "Make plates", plsMade: n => `${n} new plates made`, plsZip: "Download their engraving files (ZIP)",
      plsCols: ["Plate", "Product", "Status", "Wood", "Workshop", "Code made"], plsSearch: "Search plate or lot", plsAll: "All", plsNone: "No plates match.",
      plsOf: (n, t) => `${n} of ${t} plates`, plsBlankLeft: n => `${n} blank plate${n === 1 ? "" : "s"} left`,
      stBl: "Blank plates", stWait: "Waiting for approval", stPub: "Public passports",
      stOpen: "Wood lots in stock", stUsed: "Used up", allLotsBig: "See all wood lots",

      toApprove: "To approve", toApproveP: "Plates linked by the workshop. Check the wood, then approve.", toApproveNone: "Nothing to approve.",
      newPlatesBig: "Make new plates", allPlatesBig: "See all plates", lotPlates: "Plates linked to this lot",
      err_plate_public: "This plate is approved. Only Another Life can change it.", err_plate_linked: "This plate was already linked by another workshop.",
      err_wood: "Choose a wood lot, or Not sure.", err_count: "Enter a number from 1 to 500.", err_plate_status: "That can't be done in this plate's current status.", err_text: "Write a few words.",
    },
    id: {
      lkT: "Cari produk", lkP: "Masukkan kode di bawah kode QR pada furnitur Anda.", lkPh: "mis. 7K4M-2QXH", lkBtn: "Cari",
      lkFmt: "Format kode seperti 7K4M-2QXH: 8 huruf dan angka.", lkBad: "Kode itu sepertinya salah. Periksa setiap karakternya.", lkNone: "Belum ada produk dengan kode itu.",
      lkErr: "Terjadi kesalahan. Coba lagi sebentar lagi.", lkHint: "Ingin melihat contoh? Ketik", staffLink: "Login pabrik / staf",
      abT: "Semua batch", abLink: "Semua batch", abBig: "Lihat semua kode QR", newBig: "Buat paspor baru", abSearch: "Cari kode, daerah atau pembuat", abAllP: "Semua produk", abAllM: "Semua bulan",
      abCount: (n, t) => `${n} dari ${t} batch`, abPieces: (n) => `${n} produk total`, abNone: "Tidak ada batch yang cocok.", abCols: ["Kode", "Produk", "Status", "Kayu", "Daerah", "Jumlah", "Bengkel", "Dibuat", "Oleh"],
      tlT: "Login uji (hanya pratinjau)", tlU: "Nama pengguna", tlP: "Kata sandi", tlBtn: "Masuk", tlWrong: "Gunakan test / test di pratinjau.",
      liT: "Akses staf", liP: "Halaman ini untuk bengkel dan tim Another Life. Buka tautan pribadi yang Anda terima lewat WhatsApp untuk mendapatkan akses.", adminLink: "Admin",
      joining: "Membuka tautan Anda…", joinUsed: "Tautan ini sudah dipakai atau sudah kedaluwarsa. Minta tautan baru ke Another Life.",
      welcome: n => `Selamat datang, ${n}. Ponsel ini sekarang punya akses.`, loggedAs: n => `Masuk sebagai ${n}`, manage: "Kelola orang", by: "oleh",
      adT: "Admin", adKeyP: "Masukkan kunci admin untuk mengatur siapa yang punya akses.", adKey: "Kunci admin", adBtn: "Buka admin",
      adWrong: "Kunci itu salah.", adNotReady: "Kunci admin belum ditambahkan di Netlify.",
      adAdd: "Tambah orang", adName: "Nama, mis. Budi, bengkel", adCreate: "Buat tautan undangan",
      adLinkFor: n => `Tautan pribadi untuk ${n}`, adLinkNote: "Hanya bisa dipakai sekali, dalam 7 hari. Kirim hanya ke orang ini.",
      adCopy: "Salin tautan", adCopied: "Tersalin", adWa: "Kirim lewat WhatsApp",
      adWaMsg: (n, l) => `Halo ${n}, ini tautan pribadi Anda untuk Another Life Passport. Buka di ponsel kerja Anda: ${l}`,
      adList: "Yang punya akses", adNone: "Belum ada orang.", stWaiting: "Tautan dikirim, belum dibuka", stActive: d => `Aktif sejak ${d}`, stExpired: "Tautan kedaluwarsa, kirim yang baru",
      adNew: "Tautan baru", adRemove: "Hapus", adConfirm: n => `Hapus ${n}? Ponselnya langsung kehilangan akses.`, adYes: "Ya, hapus", adNo: "Batal", toFactory: "Ke formulir pabrik",
      newBatch: "Batch baru", q1: "Produk apa?", q2: "Kayunya berasal dari mana? (bisa diisi nanti)", q3: "Daerah (jika tahu)", q3ph: "mis. Jawa Tengah",
      q4: "Dibuat oleh", qN: "Berapa produk dalam batch ini?", q5: "Berat kemasan per produk dalam kg (jika tahu)", dateLbl: "Tanggal",
      o_house: "Rumah tua", o_bridge: "Jembatan", o_boat: "Perahu", o_other: "Lainnya",
      create: "Buat kode batch", creating: "Sedang membuat…", engrave: "Grafir kode ini di setiap produk",
      same: n => `Kode yang sama dipakai untuk semua ${n} produk dalam batch ini.`, dl: "Unduh untuk grafir (SVG)", next: "Batch berikutnya", view: "Lihat paspor",
      recent: "Batch terbaru", none: "Belum ada batch.", pcs: "pcs", logout: "Keluar",
      err_model: "Pilih produk.", err_origin: "Pilih asal kayu.", err_qty: "Isi jumlah produk (1–999).", err_kg: "Periksa beratnya.",
      err_auth: "Anda sudah keluar. Silakan masuk lagi.", err_other: "Gagal menyimpan. Periksa koneksi dan coba lagi.",
      passport: "Paspor", testBanner: "Contoh uji · bukan produk sungguhan", look: "Anda sedang melihat", h1: "Kayu ini pernah hidup sebelumnya.",
      lead: (m, o) => `Sebelum menjadi ${m}, kayu ini adalah ${o}. Sebelumnya lagi, ia adalah pohon jati yang tumbuh selama puluhan tahun. Inilah kisahnya.`,
      oPhrase: { house: "bagian dari rumah tua", bridge: "bagian dari jembatan", boat: "bagian dari perahu", other: "kayu yang sudah pernah dipakai" },
      livesK: "Kehidupannya",
      l1k: "Kehidupan 1 · puluhan tahun", l1h: "Pohon jati", l1p: "Tumbuh perlahan, lingkar demi lingkar.",
      l2k: "Kehidupan 2", l2h: { house: "Rumah tua", bridge: "Jembatan", boat: "Perahu", other: "Penggunaan pertamanya" },
      l2p: { house: "Balok yang menopang sebuah rumah selama bertahun-tahun.", bridge: "Balok yang dilalui orang untuk menyeberang.", boat: "Papan yang pernah berlayar di laut.", other: "Kayu yang sudah pernah dipakai sekali." },
      l3k: "Dibuat ulang", l3h: "Bengkel kerja",
      l3p: (by, n) => `Dipotong, dibakar, dan diminyaki dengan tangan${by ? ` oleh ${by}` : ""} di Jakarta, sebagai salah satu dari ${n} produk dalam batch ini. Dibaut agar bisa dibongkar lagi.`,
      l4k: "Kehidupan 3 · sekarang", l4h: "Di sini, bersama Anda", l4p: "Saat kehidupan ini berakhir, ia bisa diperbaiki, dirakit ulang, atau diberi kehidupan berikutnya.",
      started: m => `${m.replace(/^The /, "")} ini berawal dari sebatang pohon.`,
      s1: "Tumbuh perlahan selama puluhan tahun.",
      s2: { house: "Menopang sebuah rumah.", bridge: "Dilalui orang untuk menyeberang.", boat: "Pernah berlayar di laut.", other: "Sudah pernah dipakai." },
      s3: (by, d) => `Dibuat ulang${by ? ` oleh ${by}` : ""} di Jakarta${d ? `, ${d}` : ""}.`,
      s4: "Siap diperbaiki, dirakit ulang, atau diwariskan.",
      beforeK: m => `Sebelum menjadi ${m}`, seeOn: m => `Lihat ${m} di another-life.dk`,
      qPh: "Foto kayu sebelumnya (opsional)", qPhHint: "Asalnya: rumah, jembatan, atau perahu. Maksimal 6 foto.",
      phPick: "Ambil atau pilih foto", phSel: n => `${n} foto dipilih`, phUp: (i, n) => `Mengunggah foto ${i} dari ${n}…`,
      phErr: "Ada foto yang gagal diunggah. Tambahkan lagi di bawah.", phAdd: "Tambah foto", phFull: "Batch ini sudah punya 6 foto, jumlah maksimal.", phRemove: "Hapus",
      journeyK: "Perjalanannya", journeyT: "Jakarta ke Bali", calcK: "Kalkulator perjalanan", distK: "Jarak", distU: "km lewat darat dan feri",
      co2K: "CO₂ transportasi", co2U: "kg CO₂e untuk produk ini", madeK: "Dibuat di", madeV: "Jakarta", madeU: "di Pulau Jawa",
      legs: [["Truk", "Melintasi Pulau Jawa"], ["Feri", "Menyeberangi Selat Bali"], ["Truk", "Ke rumah barunya di Bali"]],
      noteNo: "Jarak mengikuti rute jalan yang biasa.", noteYes: "Perkiraan, memakai faktor emisi truk yang umum dan berat kemasan produk ini.",
      flatK: "Mengapa dikemas datar", flatT: "Truk yang sama. Jauh lebih sedikit udara.", flat: "Dikemas datar", asm: "Sudah dirakit",
      flatNote: "Dalam kemasan datar, jauh lebih banyak produk muat di setiap truk, jadi perjalanan lebih sedikit.",
      youK: "Arti pindaian Anda", youT: "Sekarang Anda tahu asal-usulnya.",
      c1: "Kayu pada produk ini sudah menjalani satu kehidupan.", c2: "Kisahnya tetap melekat, melalui setiap perbaikan dan setiap pemilik baru.", c3: "Kebanyakan furnitur tidak bisa menceritakan semua ini. Produk ini bisa.",
      repair: "Beri tahu kami tentang produk ini",
      rpT: "Beri tahu kami tentang produk ini", rpP: "Ada yang rusak, atau lokasinya berbeda dari yang tertulis di paspor ini? Beri tahu kami. Hanya butuh satu menit.",
      rpWhat: "Tentang apa? Centang semua yang sesuai", rpLocation: "Lokasinya berbeda dari yang tertulis di paspor",
      rpGps: "Tambahkan lokasi saya", rpGpsOk: "Lokasi ditambahkan", rpGpsNo: "Lokasi tidak bisa didapat. Ketik tempatnya saja.", rpNeedPlace: "Beri tahu kami di mana produk ini sekarang, atau tambahkan lokasi Anda.", rpLoose: "Sambungan atau baut longgar", rpBroken: "Bagian patah atau retak", rpSurface: "Permukaan aus, perlu diminyaki", rpMissing: "Ada bagian yang hilang", rpOther: "Lainnya",
      rpPhoto: "Foto (opsional)", rpPhotoBtn: "Ambil atau pilih foto", rpPhotoChange: "Ganti foto",
      rpMsg: "Ada hal lain yang perlu kami tahu? (opsional)", rpPlace: "Di mana produk ini sekarang? Tempat, nama hotel atau restoran",
      rpContact: "Email atau nomor telepon Anda, jika ingin dibalas (opsional)", rpSend: "Kirim laporan", rpSending: "Mengirim…",
      rpNeed: "Centang minimal satu kotak atau tambahkan foto.", rpErr: "Gagal mengirim. Periksa koneksi dan coba lagi.", rpBig: "Foto itu terlalu besar. Coba foto lain.",
      rpThanks: "Terima kasih banyak atas laporannya.", rpThanksP: "Laporan sudah kami terima dan akan kami periksa. Ini membantu produk ini terus dipakai, dan kisahnya tetap benar.", rpBack: "Kembali ke paspor",
      another: "Cari kode lain", site: "Kunjungi another-life.dk", loading: "Memuat…",
      ovT: "Ringkasan", stB: "Batch", stP: "Produk", stD: "Menunggu detail",
      drT: "Menunggu detail", drP: "Kode-kode ini sudah dibuat dan bisa digrafir. Bengkel masih perlu mengisi asal kayunya.",
      drNone: "Tidak ada yang menunggu. Setiap batch sudah punya kisahnya.", fillIn: "Isi",
      wsT: "Bengkel", wsP: "Setiap bengkel hanya melihat lot kayunya sendiri. Tambahkan orang yang bekerja di sana.",
      wsAdd: "Tambah bengkel", wsName: "Nama bengkel, mis. Bengkel Jakarta", wsCreate: "Tambah bengkel",
      wsNone: "Belum ada bengkel. Tambahkan satu, lalu tambahkan orang yang bekerja di sana.",
      wsSum: (o, u) => `${o} lot kayu tersedia${u ? ` · ${u} sudah habis` : ""}`,
      wsNoPeople: "Belum ada orang di sini.", noWs: "Belum masuk bengkel", noWsP: "Hanya melihat lot kayu yang ditambahkannya sendiri.",
      qWs: "Bengkel yang mana?", wsPick: "Bengkel", wsNoneOpt: "Tanpa bengkel", adAddTo: n => `Tambah orang ke ${n}`,
      stDraft: "Draf", stDone: "Lengkap", stCol: "Status", wsCol: "Bengkel", abAllS: "Semua status", abOnlyD: "Hanya draf",
      woodLater: "Belum tahu asal kayunya? Kosongkan saja. Kode disimpan sebagai draf, dan detailnya bisa diisi nanti.",
      createDraft: "Buat kode, isi nanti",
      draftRes: "Draf. Grafir sekarang. Sampai detailnya diisi, pindaian kode ini menampilkan kisah umum Another Life.",
      finish: "Isi detailnya", toFinish: "Perlu dilengkapi", toFinishP: "Kode yang sudah dibuat, tapi detail kayunya belum diisi.",
      edT: "Detail batch", edSave: "Simpan", edSaving: "Menyimpan…", edSaved: "Tersimpan.",
      edDone: "Lengkap. Pindaian kode ini sekarang menampilkan kisah lengkapnya.", edDraft: "Draf. Pindaian kode ini menampilkan kisah umum sampai Anda memilih asal kayunya.",
      edPh: "Foto kayu sebelumnya", edBack: "Kembali", edNone: "Batch ini tidak ada, atau milik bengkel lain.",
      err_workshop: "Bengkel itu sudah tidak ada.",
      dLead: m => `${m} dibuat dari kayu jati daur ulang: kayu yang sudah menjalani satu kehidupan, sebagai bagian dari rumah, jembatan, atau perahu. Sebelumnya, ia adalah pohon jati yang tumbuh selama puluhan tahun.`,
      dS2h: "Rumah, jembatan, atau perahu", dS2: "Kehidupan pertamanya, sebelum ke bengkel.", dS3: "Dibuat ulang dengan tangan di Jakarta.",
      lotsT: "Lot kayu", lotsP: "Setiap kiriman kayu bekas mendapat nomor lot. Cetak labelnya dan pasang di tumpukan kayu. Saat membuat plat, pilih lot itu: setiap plat lalu menceritakan kisah kayu tersebut.",
      lotsLink: "Lot kayu", lotNew: "Lot kayu baru", lotNewP: "Catat kayu saat tiba. Anda mendapat nomor untuk dicetak dan dipasang di tumpukan.",
      lotSrc: "Kayunya dulu apa?", lotPlace: "Asalnya: desa atau kota", lotPlacePh: "mis. Jepara", lotRegion: "Wilayah", lotRegionPh: "mis. Jawa Tengah",
      lotSupplier: "Dibeli dari (internal)", lotArrived: "Tiba", lotVolume: "Berapa banyak (mis. 2 m³, 40 balok)", lotGps: "Lokasi asal kayu (internal, opsional)", lotGpsBtn: "Pakai lokasi saya",
      lotNotes: "Catatan (internal)", lotName: "Nama singkat di label", lotNamePh: "Dibuat otomatis, mis. House · Jepara",
      lotPhotos: "Foto kayu dan tempat asalnya", lotPubPh: "Tampilkan foto ini di paspor", lotCreate: "Buat lot dan cetak label",
      lotOpen: "Tersedia", lotUsed: "Sudah habis", lotMarkUsed: "Tandai sudah habis", lotMarkOpen: "Tersedia lagi", lotPrint: "Cetak label", lotEdit: "Ubah",
      lotNone: "Belum ada lot kayu.", lotIn: n => `Terhubung ke ${n} kode`, lotBatches: "Furnitur dari lot ini", lotNoB: "Belum ada plat yang terhubung.",
      lotNotFound: "Lot ini tidak ada, atau milik bengkel lain.", lotSaved: "Tersimpan.", lotShowUsed: n => `Tampilkan ${n} lot yang sudah habis`,
      qLot: "Lot kayu yang mana? Baca nomor di label", lotTypePh: "Ketik nomor lot, mis. 2610-48", lotAdd: "Tambah", lotNo: n => `Tidak ada lot ${n} untuk bengkel ini.`,
      byHand: "Tidak ada nomor lot? Pilih kayunya secara manual", lotFromTag: "Daerah diambil dari lot.",
      tagTitle: "Cetak label ini dan pasang di tumpukan kayu", tagPrint: "Cetak", tagBack: "Kembali ke lot",
      err_lot: "Salah satu nomor lot tidak ada untuk bengkel ini.", err_lot_workshop: "Lot itu milik bengkel lain.", err_origin_lot: "Pilih kayunya dulu apa.",
      plT: "File grafir", plP: "File pelat baja (100 × 34 mm) untuk setiap plat kosong, dalam desain terbaru. Pakai ini setelah desain pelat berubah.", plBtn: "Unduh file grafir plat kosong (ZIP)", plDone: n => `Selesai. ${n} file.`,
      dlAll: "Unduh semua (ZIP)", dlAllP: "Salinan semua plat, lot kayu, batch lama, dan foto, dengan tabel yang bisa dibuka di Excel. Simpan di komputer atau Google Drive.",
      dlBusy: (i, n) => `Menyiapkan… ${i} dari ${n} foto`, dlDone: "Sudah diunduh.", lotsSum: (o, u) => `${o} tersedia · ${u} sudah habis`,
      navB: "Semua furnitur", navLots: "Kayu", navNew: "Paspor baru", navOv: "Beranda", navOvS: "Awal", navNewS: "Baru", navBS: "Furnitur", navLotsS: "Kayu", navOvD: "Ringkasan dan tim", navNewD: "Kode untuk furnitur baru", navBD: "Semua batch yang dibuat", navLotsD: "Kiriman kayu di gudang", stLots: "Lot kayu tersedia", newLotBig: "Lot kayu baru",
      matK: "Catatan material · internal", matP: "Semua yang diketahui tentang kayu ini, disimpan di sini agar tidak bergantung pada halaman luar. Tidak pernah tampil di paspor.",
      mDescribed: "Material, sesuai keterangan", mSpecies: "Jenis kayu sudah diverifikasi?", mPrevUse: "Penggunaan sebelumnya", mArea: "Daerah asal", mRoute: "Rantai pasok",
      mPurchase: "Status pembelian", mDims: "Ukuran (rentang)", mLimits: "Yang belum diverifikasi / batasan",
      mExtT: "Catatan luar (mis. paspor pemasok): judul", mExtU: "Tautan", mExtV: "Versi", mExtD: "Tanggal terbit",
      mSources: "Dokumen sumber: satu per baris, sebagai  judul | tanggal (YYYY-MM-DD) | yang didukung",
      mPieces: "Daftar potongan", mPiecesSum: (n, v) => `${n} potong · ${v} m³ kotor`, mPiecesNone: "Belum ada potongan yang dicatat.",
      mPaste: "Tempel atau ubah daftar potongan: satu potong per baris, sebagai  nomor tebal lebar panjang  (mm). Menyalin baris dari Excel atau tabel juga bisa.",
      mCols: ["Potong", "T mm", "L mm", "P mm", "m³"], mShow: "Tampilkan semua potongan", mSave: "Simpan catatan material", mSaved: "Catatan material tersimpan.",
      mBadLines: n => `${n} baris tidak terbaca dan tidak dimasukkan.`,
      docsK: "Dokumen · internal", docsP: "Pindaian dan file: faktur, surat desa, sertifikat, daftar ukur, salinan catatan luar. PDF atau gambar, maksimal 4 MB per file.",
      docsNone: "Belum ada dokumen.", docAdd: "Tambah dokumen", docNote: "Catatan untuk unggahan berikutnya (opsional)", docUp: (i, n) => `Mengunggah ${i} dari ${n}…`,
      docBig: "Terlalu besar (lebih dari 4 MB). Perkecil PDF atau pindai dengan resolusi lebih rendah.", docBadType: "Hanya file PDF atau gambar.", docOpen: "Buka", docDl: "Unduh",
      pBlankH: "Produk ini masih dibuat.", pBlankP: "Platnya sudah siap, tetapi kisahnya belum ditulis. Kembali lagi nanti.",
      pWaitH: "Hampir siap.", pWaitP: "Kisah produk ini sedang diperiksa. Kembali lagi dalam beberapa hari.",
      plCode: "Plat", pLook: "Jati daur ulang", pLead: o => `Sebelum menjadi furnitur, kayu ini adalah ${o}. Sebelumnya lagi, ia adalah pohon jati yang tumbuh selama puluhan tahun. Inilah kisahnya.`,
      pLeadUnsure: "Produk ini dibuat dari kayu jati daur ulang: kayu yang sudah menjalani satu kehidupan, sebagai bagian dari rumah, jembatan, atau perahu. Sebelumnya, ia adalah pohon jati yang tumbuh selama puluhan tahun.",
      pUnsure: "Kami tidak tahu pasti dari kiriman mana kayu ini berasal, jadi kami tidak menebak.", and: "dan",
      pStarted: "Kayu ini berawal dari sebatang pohon.", pBefore: "Sebelum menjadi furnitur", pSee: "Lihat koleksinya di another-life.dk", pSince: "Sejak itu",
      navLink: "Hubungkan plat", navLinkS: "Plat", navLinkD: "Pindai plat, pilih kayu", navPl: "Semua plat", navPlS: "Daftar", navPlD: "Semua plat yang dibuat",
      lnT: "Hubungkan plat", lnP: "Pasang plat kosong di rangka belakang furnitur yang sudah jadi. Lalu pindai dengan kamera ponsel, atau ketik kode di bawah kode QR.",
      lnBtn: "Buka plat", lnNotPlate: "Itu bukan kode plat. Kode plat seperti 7K4M-2QXH.", lnNone: "Tidak ada plat dengan kode itu.",
      st_blank: "Kosong", st_linked: "Menunggu persetujuan", st_public: "Publik",
      lnQ: "Kayu yang mana? Baca nomor lot di label. Pilih semua yang dipakai.", lnUnsure: "Tidak yakin", lnUnsureP: "Jangan menebak. Paspor akan menyebut kami tidak tahu.",
      lnPhoto: "Foto furnitur yang sudah jadi (opsional)", lnGo: "Hubungkan plat", lnSave: "Simpan perubahan", lnNeed: "Pilih lot kayu, atau Tidak yakin.",
      lnDone: "Selesai. Another Life akan memeriksanya sebelum tampil publik.", lnNext: "Hubungkan plat berikutnya",
      lnPublic: "Plat ini sudah disetujui dan publik. Hanya Another Life yang bisa mengubahnya.", lnOther: "Plat ini sudah dihubungkan oleh bengkel lain.",
      lnBlankNote: "Kosong: pindaian menampilkan “masih dibuat”.", lnWaitNote: "Menunggu persetujuan: pindaian menampilkan “hampir siap”.", lnPubNote: "Publik: pindaian menampilkan kisah lengkapnya.",
      plApprove: "Setujui dan tampilkan", plApproved: "Disetujui. Paspor sudah publik.", plLinkPub: "Hubungkan dan tampilkan",
      plReset: "Hapus tautan (furnitur salah)", plResetQ: "Hapus tautan? Plat menjadi kosong lagi. Riwayatnya tetap disimpan.", plYes: "Ya, hapus",
      plEvent: "Tambahkan ke kisahnya: perbaikan, bagian baru, pindah", plEventPh: "mis. Kaki diganti, dipindah ke teras kolam", plEventBtn: "Tambah",
      plHist: "Riwayat · bisa ditambah, tidak bisa diubah", plMade: "Kode dibuat", plWood: "Kayu", plWs: "Bengkel", plLinkedK: "Dihubungkan", plApprovedK: "Disetujui",
      plsMake: "Buat plat baru", plsMakeP: "Satu plat untuk setiap furnitur. Setiap plat mendapat kode acak sendiri yang tidak pernah dipakai lagi. Pilih lot kayunya: semua plat dalam batch langsung menceritakan kisah kayu itu.",
      fT: "File grafir", fP: n => `${n} plat baja untuk Another Life. Satu file per plat: setiap plat punya kode dan kode QR sendiri. Grafir setiap file pada satu plat, 1:1, tanpa perubahan.`,
      fFmt: "Format file", fFmts: { dxf: "DXF (kebanyakan software laser)", eps: "EPS", svg: "SVG" }, fDl: "Unduh semua file (ZIP)", fSpec: "Spesifikasi plat (PDF): ukuran, lubang, bahan, ketebalan",
      fExp: d => `Tautan ini berlaku sampai ${d}.`, fNone: "Tautan ini sudah kedaluwarsa atau tidak ada. Minta tautan baru ke Another Life.",
      shT: "Tautan untuk pembuat plat", shP: "Mereka membukanya tanpa login dan mengunduh filenya sendiri, dalam DXF, EPS atau SVG, beserta spesifikasi plat. Tautan berlaku 90 hari.",
      shBtn: "Bagikan tautan", shSel: n => `Bagikan tautan untuk ${n} yang dipilih`, shMsg: (n, u) => `File grafir untuk ${n} plat Another Life (DXF / EPS / SVG) dan spesifikasi plat: ${u}`, shClose: "Tutup",
      plsSpec: "Spesifikasi plat untuk produsen (PDF)", plsSpecP: "Ukuran, lubang, bahan, grafir, dan format file. Kirim tautannya ke pembuat plat mana pun: mereka bisa membuka dan mengunduhnya tanpa login.", plsSpecDl: "Unduh", plsSpecMsg: u => `Spesifikasi plat baja Another Life (PDF): ${u}`, plsLot: "Lot kayu", plsLotLater: "Pilih nanti (plat kosong)", plsProd: "Produk (opsional)", plsNoProd: "Tanpa produk", plsAllProd: "Semua produk", plsAllLots: "Semua kayu", plsNoLot: "Belum ada kayu",
      plsSort: ["Terbaru dulu", "Terlama dulu", "Kode", "Produk", "Lot kayu"], plsSel: n => `${n} dipilih`, plsSelShown: n => `Pilih semua yang tampil (${n})`,
      plsSetLot: "Ganti lot kayu ke…", plsSetProd: "Ganti produk ke…", plsToBlank: "Tanpa kayu (kosong lagi)", plsApply: "Terapkan", plsEdited: n => `${n} plat diubah.`,
      plsEditK: "Ubah yang dipilih", plsWoodOf: l => `Kayu: ${l}`, plsByBatch: "Per batch", plsByPlate: "Per plat", plsShow: "Tampilkan",
      plsBatchesOf: (n, t) => `${n} dari ${t} batch`, plsBatch: (n, when) => `${n} plat · ${when}`, plsBatchZip: "Unduh file grafir (ZIP)",
      plsList: "Lihat plat", plsHide: "Sembunyikan plat", plsDelBatch: "Hapus batch", plsSelAll: "Pilih semua", plsSelNone: "Batalkan pilihan", plsDelSel: n => `Hapus ${n} yang dipilih`,
      delT: n => `Hapus ${n} plat?`, delP: "Plat dipindahkan ke Plat terhapus dan bisa dikembalikan di sana dengan kode yang sama. Sampai saat itu kode QR-nya menampilkan “tidak ditemukan”. Ketik DELETE untuk konfirmasi.",
      delYes: "Hapus", delNo: "Batal", delDone: n => `${n} plat dihapus. Bisa dikembalikan di bagian Plat terhapus.`,
      trT: "Plat terhapus", trP: "Cadangan semua plat yang dihapus. Kembalikan untuk memasangnya lagi dengan kode yang sama.", trOpen: n => `Lihat plat terhapus (${n})`,
      trRestore: n => `Kembalikan ${n} yang dipilih`, trDone: n => `${n} dikembalikan.`, trNone: "Tidak ada plat terhapus.", trWhen: (d, by) => `Dihapus ${d}${by ? ` oleh ${by}` : ""}`,
      plsCount: "Berapa plat?", plsBtn: "Buat plat", plsMade: n => `${n} plat baru dibuat`, plsZip: "Unduh file grafirnya (ZIP)",
      plsCols: ["Plat", "Produk", "Status", "Kayu", "Bengkel", "Kode dibuat"], plsSearch: "Cari plat atau lot", plsAll: "Semua", plsNone: "Tidak ada plat yang cocok.",
      plsOf: (n, t) => `${n} dari ${t} plat`, plsBlankLeft: n => `${n} plat kosong tersisa`,
      stBl: "Plat kosong", stWait: "Menunggu persetujuan", stPub: "Paspor publik",
      stOpen: "Lot kayu tersedia", stUsed: "Sudah habis", allLotsBig: "Lihat semua lot kayu",

      toApprove: "Perlu disetujui", toApproveP: "Plat yang dihubungkan bengkel. Periksa kayunya, lalu setujui.", toApproveNone: "Tidak ada yang perlu disetujui.",
      newPlatesBig: "Buat plat baru", allPlatesBig: "Lihat semua plat", lotPlates: "Plat yang terhubung ke lot ini",
      err_plate_public: "Plat ini sudah disetujui. Hanya Another Life yang bisa mengubahnya.", err_plate_linked: "Plat ini sudah dihubungkan oleh bengkel lain.",
      err_wood: "Pilih lot kayu, atau Tidak yakin.", err_count: "Isi angka 1 sampai 500.", err_plate_status: "Itu tidak bisa dilakukan pada status plat ini.", err_text: "Tulis beberapa kata.",
    }
  };

  const TEST_BATCH = { kind: "plate", code: "TEST", status: "complete", unsure: false, origins: ["bridge"], origin: "bridge", region: "Central Java", lots: [{ label: "LOT 2610-48", origin: "bridge" }], route: "jakarta-bali", made: new Date().toISOString(), photos: ["test1", "test2"], events: [] };
  // The plate specification is a public file, so a plate maker can open the link without logging in.
  const SPEC_URL = `https://${PUBLIC_HOST.toLowerCase()}/passport-app/plate-spec.pdf`;
  const photoUrl = (code, id) => code === "TEST" ? `/passport-app/wood-${id}.jpg` : /^L\d+\//.test(id) ? `${API}?lphoto=${id.slice(1)}` : `${API}?photo=${encodeURIComponent(code)}/${id}`;
  const lotPhotoUrl = (n, id) => `${API}?lphoto=${n}/${id}`;
  // Lot numbers are stored as YYMMNN (261048) and shown as 2610-48.
  const lotNo = n => { const s = String(n); return s.length === 6 ? s.slice(0, 4) + "-" + s.slice(4) : s; };
  const SITE = "https://another-life.dk";
  const productUrl = m => `${SITE}/${m.toLowerCase().replace(/\s+/g, "-")}.html`;

  // ---------- helpers
  const $ = s => document.querySelector(s);
  const app = $("#app");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (v, d) => v.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  let lang = store.get("al-lang") || ((navigator.language || "").toLowerCase().startsWith("id") ? "id" : "en");
  const t = () => T[lang];
  const dateStr = iso => new Date(iso).toLocaleDateString(lang === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short", year: "numeric" });

  function checkLetter(core) { const d = core.replace(/\D/g, ""); let s = 0; for (let i = 0; i < d.length; i++) s += Number(d[i]) * (i + 3); return CHECK[s % CHECK.length]; }
  function parseCode(input) {
    const v = String(input || "").trim().toUpperCase().replace(/\s+/g, "");
    const m = v.match(/^AL-(\d{4})-(\d{2,3})-([A-Z])$/);
    if (!m) return { error: "format" };
    if (checkLetter(`AL-${m[1]}-${m[2]}`) !== m[3]) return { error: "check" };
    return { code: v };
  }
  // Plate codes: 7 random characters + 1 check character, shown as 7K4M-2QXH. No 0, O, 1, I or L.
  const PLATE_ALPHA = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  function plateCheck(b) { let s = 0; for (let i = 0; i < b.length; i++) s += (PLATE_ALPHA.indexOf(b[i]) + 1) * (i + 2); return PLATE_ALPHA[s % PLATE_ALPHA.length]; }
  function parsePlate(input) {
    const v = String(input || "").trim().toUpperCase().replace(/[\s-]+/g, "");
    if (v.length !== 8 || [...v].some(c => !PLATE_ALPHA.includes(c))) return { error: "format" };
    if (plateCheck(v.slice(0, 7)) !== v[7]) return { error: "check" };
    return { code: v.slice(0, 4) + "-" + v.slice(4), plate: true };
  }
  // A plate code, or an older batch code (AL-2610-03-Q), which keeps working.
  function parseAny(input) {
    const b = parseCode(input); if (!b.error) return b;
    const p = parsePlate(input); if (!p.error) return p;
    return { error: b.error === "check" || p.error === "check" ? "check" : "format" };
  }
  async function api(params, body) {
    const opts = body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" } : { credentials: "same-origin" };
    const res = await fetch(API + (params ? "?" + params : ""), opts);
    let data = {}; try { data = await res.json(); } catch (e) {}
    return { status: res.status, data };
  }

  // QR in uppercase alphanumeric mode: smaller code, easier to engrave.
  function qrSvg(code, withText) {
    const q = qrcode(0, "Q");
    q.addData(`HTTPS://${PUBLIC_HOST}/${code}`, "Alphanumeric");
    q.make();
    const n = q.getModuleCount(), quiet = 4, size = n + quiet * 2;
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
    const textH = withText ? 6 : 0;
    const text = withText ? `<text x="${size / 2}" y="${size + 3.6}" text-anchor="middle" font-family="IBM Plex Mono, Menlo, monospace" font-size="3.2" letter-spacing="0.5" fill="#000">${esc(code)}</text>` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size + textH}" shape-rendering="crispEdges"><rect width="${size}" height="${size + textH}" fill="#fff"/><path d="${d}" fill="#000"/>${text}</svg>`;
  }
  // The engraving file (100 x 34 mm steel plate, text as outlines) is made by the server and downloaded as a normal file,
  // which works on phones too.
  const plateUrl = (code, view, fmt) => `${API}?plate=${encodeURIComponent(code)}${view ? "&view=1" : ""}${fmt && fmt !== "svg" ? `&fmt=${fmt}` : ""}`;
  function downloadSvg(code) {
    const a = document.createElement("a");
    a.href = plateUrl(code); a.download = ""; // the server names the file: product, code, date
    document.body.appendChild(a); a.click(); a.remove();
  }

  // ---------- routing
  function route() {
    const p = decodeURIComponent(location.pathname.slice(BASE.length).replace(/^\/+|\/+$/g, ""));
    if (!p) return { view: "lookup" };
    if (p.toLowerCase() === "login") return { view: "login" };
    if (p.toLowerCase() === "factory") return { view: "factory" };
    if (p.toLowerCase() === "admin") return { view: "admin" };
    if (p.toLowerCase() === "batches") return { view: "batches" };
    if (p.toLowerCase() === "link") return { view: "link" };
    if (p.toLowerCase() === "plates") return { view: "plates" };
    if (/^files\/[A-Za-z0-9_-]{16,40}$/.test(p)) return { view: "files", token: p.slice(6) };
    if (/^plate\//i.test(p)) return { view: "plate", code: p.slice(6).toUpperCase() };
    if (/^join\//i.test(p)) return { view: "join", token: p.slice(5) };
    if (/^edit\//i.test(p)) return { view: "edit", code: p.slice(5).toUpperCase() };
    if (p.toLowerCase() === "lots") return { view: "lots" };
    let lm = p.match(/^lot\/([\d-]+)\/tag$/i);
    if (lm) return { view: "tag", n: Number(lm[1].replace(/-/g, "")) };
    lm = p.match(/^lot\/([\d-]+)\/passport$/i);
    if (lm) return { view: "lotpass", n: Number(lm[1].replace(/-/g, "")) };
    lm = p.match(/^lot\/([\d-]+)\/repair$/i);
    if (lm) return { view: "repair", code: "LOT " + lotNo(Number(lm[1].replace(/-/g, ""))), lot: Number(lm[1].replace(/-/g, "")) };
    lm = p.match(/^lot\/([\d-]+)$/i);
    if (lm) return { view: "lot", n: Number(lm[1].replace(/-/g, "")) };
    const m = p.match(/^(.+)\/repair$/i);
    if (m) { const pl = parsePlate(m[1]); return { view: "repair", code: m[1].toLowerCase() === "test" ? "TEST" : pl.error ? m[1].toUpperCase() : pl.code }; }
    if (p.toLowerCase() === "test") return { view: "passport", code: "TEST" };
    const pl = parsePlate(p);
    return { view: "passport", code: pl.error ? p.toUpperCase() : pl.code };
  }
  function go(path) { history.pushState(null, "", BASE + "/" + path); render(); window.scrollTo(0, 0); }
  window.addEventListener("popstate", render);
  document.addEventListener("click", e => {
    const a = e.target.closest("a[data-go]");
    if (a) { e.preventDefault(); go(a.dataset.go); }
  });

  // ---------- language
  function setLang(l) {
    lang = l; store.set("al-lang", l); document.documentElement.lang = l;
    document.querySelectorAll("[data-lang]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === l)));
    render(true);
  }
  document.querySelectorAll("[data-lang]").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));
  $("#homeLink").href = SITE;

  // ---------- views
  let current = null, cache = {}, form = null, who = {};

  // One staff menu, always in the same place (under the logo), on every staff page.
  const NAV_OF = { admin: "admin", link: "plates", plate: "plates", plates: "plates", factory: "plates", edit: "plates", batches: "plates", lots: "lots", lot: "lots", tag: "lots", lotpass: "lots" };
  function showNav() {
    const nav = $("#snav"), r = route(), cur = NAV_OF[r.view];
    if (!nav) return;
    if (!cur || !who.staff) { nav.hidden = true; return; }
    const L = t();
    const ic = {
      admin: '<path d="M3 9.5 10 4l7 5.5V16H3z"/><path d="M8 16v-4h4v4"/>',
      factory: '<rect x="3.5" y="3.5" width="13" height="13"/><path d="M10 7v6M7 10h6"/>',
      batches: '<path d="M4 6h12M4 10h12M4 14h12"/>',
      plates: '<path d="M4 6h12M4 10h12M4 14h12"/>',
      link: '<rect x="3.5" y="5.5" width="13" height="9" rx="1"/><path d="M6.5 8.5h3v3h-3zM12 9h2M12 11h2"/>',
      lots: '<ellipse cx="6" cy="10" rx="2.5" ry="4"/><path d="M6 6h9M6 14h9M15 6a2.5 4 0 0 1 0 8"/>'
    };
    const items = [who.admin ? ["admin", L.navOv, L.navOvS, L.navOvD] : null, ["plates", L.navPl, L.navPlS, L.navPlD], ["lots", L.navLots, L.navLotsS, L.navLotsD]].filter(Boolean);
    $("#snavIn").innerHTML = items.map(([k, label, short, desc]) => `<a href="${BASE}/${k}" data-go="${k}" ${k === cur ? 'aria-current="page"' : ""}><svg class="ni" viewBox="0 0 20 20" aria-hidden="true">${ic[k]}</svg><span class="nt"><span class="lg">${esc(label)}</span><span class="sm">${esc(short)}</span><span class="nd">${esc(desc)}</span></span></a>`).join("") +
      `<button type="button" class="snav-out" id="snavOut" title="${esc(who.name ? L.loggedAs(who.name) + " · " : "")}${L.logout}" aria-label="${L.logout}"><span class="lg">${L.logout}</span><svg class="sm" viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4H4v12h4M12 6l4 4-4 4M16 10H8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    nav.hidden = false;
    $("#snavOut").addEventListener("click", async () => { await api("", { action: "logout" }).catch(() => {}); who = {}; form = null; adminState.link = null; nav.hidden = true; go(""); });
  }

  function render(langOnly) {
    const r = route();
    showNav();
    $("#banner").hidden = true;
    document.body.classList.toggle("tagmode", r.view === "tag");
    document.body.classList.toggle("wide", !!NAV_OF[r.view]);
    document.querySelectorAll("[data-lang]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    document.documentElement.lang = lang;
    if (r.view === "lookup") return viewLookup(langOnly);
    if (r.view === "login") return viewLogin();
    if (r.view === "factory") return viewFactory(langOnly);
    if (r.view === "admin") return viewAdmin(langOnly);
    if (r.view === "batches") return viewBatches(langOnly);
    if (r.view === "link") { history.replaceState(null, "", BASE + "/plates"); return render(); } // plates are linked to the wood when they are made
    if (r.view === "lotpass") return viewLotPassport(r.n);
    if (r.view === "plates") return viewPlates(langOnly);
    if (r.view === "files") return viewFiles(r.token);
    if (r.view === "plate") return viewPlate(r.code, langOnly);
    if (r.view === "join") return viewJoin(r.token);
    if (r.view === "edit") return viewEdit(r.code, langOnly);
    if (r.view === "lots") return viewLots(langOnly);
    if (r.view === "lot") return viewLot(r.n, langOnly);
    if (r.view === "tag") return viewTag(r.n);
    if (r.view === "repair") return viewRepair(r.code, r.lot);
    return viewPassport(r.code);
  }

  function viewLookup(keep) {
    const prev = keep ? ($("#lkIn") || {}).value || "" : "";
    const L = t();
    document.title = "Another Life Passport";
    app.innerHTML = `
      <section>
        <span class="k">${PUBLIC_HOST.toLowerCase()}</span>
        <h1>${L.lkT}</h1>
        <p class="lead">${L.lkP}</p>
        <form class="form" id="lkForm" style="gap:10px" novalidate>
          <input type="text" class="code-in" id="lkIn" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${L.lkPh}" aria-label="${L.lkT}" value="${esc(prev)}">
          <button class="btn" type="submit">${L.lkBtn}</button>
          <p class="msg" id="lkMsg" role="status"></p>
        </form>
        <p class="fine">${L.lkHint} <button type="button" class="linkish" id="lkTest">test</button></p>
      </section>
      <section class="foot"><a class="staff" href="${BASE}/login" data-go="login">${L.staffLink}</a></section>`;
    $("#lkTest").addEventListener("click", () => go("test"));
    $("#lkForm").addEventListener("submit", async e => {
      e.preventDefault();
      const v = $("#lkIn").value.trim(), msg = $("#lkMsg");
      msg.className = "msg";
      if (v.toLowerCase() === "test") return go("test");
      const p = parseAny(v);
      if (p.error) { msg.textContent = p.error === "check" ? L.lkBad : L.lkFmt; msg.classList.add("bad"); return; }
      msg.textContent = L.loading;
      const { status, data } = await api("code=" + encodeURIComponent(p.code)).catch(() => ({ status: 0, data: {} }));
      if (status === 200) { cache[p.code] = data.plate || data.batch; return go(p.code); }
      msg.textContent = status === 404 ? L.lkNone : L.lkErr; msg.classList.add("bad");
    });
  }

  async function viewLogin() {
    const L = t();
    document.title = L.liT + " · Another Life Passport";
    app.innerHTML = `
      <section>
        <span class="k">${PUBLIC_HOST.toLowerCase()}</span>
        <h1>${L.liT}</h1>
        <p class="lead">${L.liP}</p>
      </section>
      <section id="testBox" hidden>
        <span class="k">${L.tlT}</span>
        <form class="form" id="tlForm" style="gap:10px">
          <label class="q"><span>${L.tlU}</span><input type="text" id="tlU" autocomplete="username" autocapitalize="none"></label>
          <label class="q"><span>${L.tlP}</span><input type="password" id="tlP" autocomplete="current-password"></label>
          <button class="btn" type="submit" id="tlBtn">${L.tlBtn}</button>
          <p class="msg bad" id="tlMsg" role="status"></p>
        </form>
      </section>
      <section class="foot"><a class="staff" href="${BASE}/admin" data-go="admin">${L.adminLink}</a></section>`;
    const me = (await api("me=1").catch(() => ({ data: {} }))).data;
    if (me.staff) return go(me.admin ? "admin" : "plates");
    if (!me.testLogin || !$("#testBox")) return;
    $("#testBox").hidden = false;
    $("#tlForm").addEventListener("submit", async e => {
      e.preventDefault();
      const btn = $("#tlBtn"); btn.disabled = true;
      const { status } = await api("", { action: "test-login", username: $("#tlU").value, password: $("#tlP").value }).catch(() => ({ status: 0 }));
      btn.disabled = false;
      if (status === 200) return go("admin");
      $("#tlMsg").textContent = status === 401 ? L.tlWrong : L.lkErr;
    });
  }

  async function viewJoin(token) {
    const L = t();
    app.innerHTML = `<section><span class="k">${PUBLIC_HOST.toLowerCase()}</span><h1>${L.liT}</h1><p class="lead" id="jMsg">${L.joining}</p></section>`;
    // Remove the secret from the address bar and history straight away
    history.replaceState(null, "", BASE + "/login");
    const { status, data } = await api("", { action: "join", token }).catch(() => ({ status: 0, data: {} }));
    if (status === 200) {
      $("#jMsg").textContent = L.welcome(data.name);
      setTimeout(() => go("plates"), 1400);
    } else {
      $("#jMsg").textContent = status === 404 ? L.joinUsed : L.lkErr;
      $("#jMsg").className = "msg bad";
    }
  }

  let adminState = { link: null };
  async function viewAdmin(langOnly) {
    const L = t();
    document.title = L.adT + " · Another Life Passport";
    const me = (await api("me=1").catch(() => ({ data: {} }))).data;
    if (!me.admin) {
      app.innerHTML = `
        <section>
          <span class="k">${L.adminLink}</span>
          <h1>${L.adT}</h1>
          <p class="lead">${L.adKeyP}</p>
          <form class="form" id="akForm" style="gap:10px">
            <label class="q"><span>${L.adKey}</span><input type="password" id="akIn" autocomplete="current-password" required></label>
            <button class="btn" type="submit" id="akBtn">${L.adBtn}</button>
            <p class="msg bad" id="akMsg" role="status">${me.adminReady === false ? L.adNotReady : ""}</p>
          </form>
        </section>`;
      $("#akForm").addEventListener("submit", async e => {
        e.preventDefault();
        const btn = $("#akBtn"); btn.disabled = true;
        const { status } = await api("", { action: "admin-login", key: $("#akIn").value }).catch(() => ({ status: 0 }));
        btn.disabled = false;
        if (status === 200) return viewAdmin();
        $("#akMsg").textContent = status === 503 ? L.adNotReady : status === 401 ? L.adWrong : L.lkErr;
      });
      return;
    }
    who = me; showNav();
    const link = adminState.link;
    app.innerHTML = `
      <section>
        <h1>${L.navOv}</h1>
        <div class="stats four" id="ovStats">
          <a class="stat" href="${BASE}/plates" data-go="plates"><span class="k">${L.stPub}</span><b>–</b></a>
          <a class="stat" href="${BASE}/plates" data-go="plates"><span class="k">${L.stBl}</span><b>–</b></a>
          <a class="stat" href="${BASE}/lots" data-go="lots"><span class="k">${L.stOpen}</span><b>–</b></a>
          <a class="stat" href="${BASE}/lots" data-go="lots"><span class="k">${L.stUsed}</span><b>–</b></a>
        </div>
        <div class="three-btn"><a class="btn" href="${BASE}/plates" data-go="plates">${L.newPlatesBig}</a><a class="btn ghost" href="${BASE}/lots" data-go="lots">${L.newLotBig}</a><a class="btn ghost" href="${BASE}/plates" data-go="plates">${L.allPlatesBig}</a></div>
      </section>
      ${link ? `<section><div class="invite">
          <span class="k">${esc(L.adLinkFor(link.name))}</span>
          <input type="text" id="invLink" readonly value="${esc(link.url)}">
          <p class="fine">${L.adLinkNote}</p>
          <div class="two-btn"><button class="btn" type="button" id="invCopy">${L.adCopy}</button>
          <a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(L.adWaMsg(link.name, link.url))}">${L.adWa}</a></div>
        </div></section>` : ""}
      <section>
        <span class="k">${L.lotsT}</span>
        <p class="fine" id="ovLots">${L.loading}</p>
      </section>
      <section>
        <span class="k">${L.wsT}</span>
        <p class="fine">${L.wsP}</p>
        <div id="wsList"><p class="fine" style="padding:12px 0">${L.loading}</p></div>
        <form class="form inline-add" id="wsForm">
          <label class="q"><span>${L.wsAdd}</span><input type="text" id="wsName" maxlength="40" placeholder="${L.wsName}" required></label>
          <button class="btn ghost" type="submit" id="wsBtn">${L.wsCreate}</button>
        </form>
      </section>
      <section>
        <span class="k">Backup</span>
        <p class="fine">${L.dlAllP}</p>
        <button class="btn ghost" type="button" id="dlAll">${L.dlAll}</button>
        <p class="msg" id="dlMsg" role="status"></p>
      </section>

`;
    $("#dlAll").addEventListener("click", downloadEverything);
    if (link) {
      $("#invCopy").addEventListener("click", async () => {
        const inp = $("#invLink");
        try { await navigator.clipboard.writeText(inp.value); } catch (e) { inp.select(); document.execCommand && document.execCommand("copy"); }
        $("#invCopy").textContent = L.adCopied;
      });
    }
    $("#wsForm").addEventListener("submit", async e => {
      e.preventDefault();
      const name = $("#wsName").value.trim(); if (!name) return;
      $("#wsBtn").disabled = true;
      await api("", { action: "add-workshop", name }).catch(() => {});
      viewAdmin();
    });
    loadOverview();
  }

  // Everything on the admin page that needs data: the numbers, drafts, workshops and their people.
  async function loadOverview() {
    const L = t();
    const [u, bt, lt] = await Promise.all([api("users=1"), api("plates=1"), api("lots=1")].map(p => p.catch(() => ({ status: 0, data: {} }))));
    if ($("#ovLots") && lt.status === 200) {
      const ls = lt.data.lots, open = ls.filter(l => l.status !== "used");
      $("#ovLots").outerHTML = `<p class="fine">${ls.length ? L.lotsSum(open.length, ls.length - open.length) : L.lotNone}</p><div class="recent">${open.slice(0, 6).map(l => `<div class="rrow lotrow"><a class="lotnum" href="${BASE}/lot/${l.n}" data-go="lot/${l.n}">${lotNo(l.n)}</a><div><b>${esc(l.name)}</b><br><small>${esc(L["o_" + l.origin] || "")}${l.arrived ? ` · ${dateStr(l.arrived)}` : ""}${l.usedBy.length ? ` · ${L.lotIn(l.usedBy.length)}` : ""}</small></div><div class="acts"><a class="linkish" href="${BASE}/lot/${l.n}/tag" data-go="lot/${l.n}/tag">${L.lotPrint}</a></div></div>`).join("")}</div>`;
    }
    if (!$("#wsList")) return;
    if (u.status !== 200 || bt.status !== 200) { $("#wsList").innerHTML = `<p class="fine">${L.lkErr}</p>`; return; }
    const users = u.data.users, workshops = u.data.workshops, plates = bt.data.plates;
    const openLots = lt.status === 200 ? lt.data.lots.filter(l => l.status !== "used") : [];
    const stats = [plates.filter(p => p.status === "public").length, bt.data.blank, openLots.length, lt.status === 200 ? lt.data.lots.length - openLots.length : 0];
    $("#ovStats").querySelectorAll("b").forEach((el, i) => { el.textContent = fmt(stats[i], 0); });

    const person = p => {
      const st = p.joined ? L.stActive(dateStr(p.joined)) : p.waiting ? L.stWaiting : L.stExpired;
      return `<div class="rrow" data-row="${esc(p.id)}"><div><b>${esc(p.name)}</b><br><small>${esc(st)}</small></div>
        <div class="acts"><select class="mini" data-mv="${esc(p.id)}" aria-label="${L.wsPick}"><option value="">${L.wsNoneOpt}</option>${workshops.map(w => `<option value="${esc(w.id)}" ${w.id === p.workshopId ? "selected" : ""}>${esc(w.name)}</option>`).join("")}</select>
        <button type="button" class="linkish" data-new="${esc(p.id)}">${L.adNew}</button><button type="button" class="linkish" data-rm="${esc(p.id)}" data-name="${esc(p.name)}">${L.adRemove}</button></div></div>`;
    };
    const addForm = (wsId, label) => `<form class="form inline-add" data-add="${esc(wsId)}"><label class="q"><span>${esc(label)}</span><input type="text" maxlength="40" placeholder="${L.adName}" required></label><button class="btn" type="submit">${L.adCreate}</button></form>`;
    const known = new Set(workshops.map(w => w.id));
    const loose = users.filter(p => !p.workshopId || !known.has(p.workshopId));
    $("#wsList").innerHTML = (workshops.length ? workshops.map(w => {
      const wl = (lt.status === 200 ? lt.data.lots : []).filter(l => l.workshopId === w.id), wo = wl.filter(l => l.status !== "used").length, people = users.filter(p => p.workshopId === w.id);
      return `<div class="ws"><div class="ws-h"><h3>${esc(w.name)}</h3><small>${esc(L.wsSum(wo, wl.length - wo))}</small></div>
        <div class="recent">${people.length ? people.map(person).join("") : `<p class="fine" style="padding:12px 0">${L.wsNoPeople}</p>`}</div>
        ${addForm(w.id, L.adAddTo(w.name))}</div>`;
    }).join("") : `<p class="fine" style="padding:12px 0">${L.wsNone}</p>`) +
      (loose.length || !workshops.length ? `<div class="ws"><div class="ws-h"><h3>${L.noWs}</h3><small>${L.noWsP}</small></div>
        <div class="recent">${loose.map(person).join("")}</div>${workshops.length ? "" : addForm("", L.adAdd)}</div>` : "");

    const box = $("#wsList");
    box.querySelectorAll("[data-add]").forEach(f => f.addEventListener("submit", async e => {
      e.preventDefault();
      const name = f.querySelector("input").value.trim(); if (!name) return;
      f.querySelector("button").disabled = true;
      const { status, data } = await api("", { action: "add-user", name, workshopId: f.dataset.add }).catch(() => ({ status: 0, data: {} }));
      if (status === 201) { adminState.link = { name: data.user.name, url: `${location.origin}${BASE}/join/${data.token}` }; viewAdmin(); window.scrollTo(0, 0); return; }
      f.querySelector("button").disabled = false;
    }));
    box.querySelectorAll("[data-mv]").forEach(sel => sel.addEventListener("change", async () => {
      sel.disabled = true;
      await api("", { action: "set-user-workshop", id: sel.dataset.mv, workshopId: sel.value }).catch(() => {});
      loadOverview();
    }));
    box.querySelectorAll("[data-new]").forEach(x => x.addEventListener("click", async () => {
      const { status, data } = await api("", { action: "new-link", id: x.dataset.new }).catch(() => ({ status: 0, data: {} }));
      if (status === 200) { adminState.link = { name: data.user.name, url: `${location.origin}${BASE}/join/${data.token}` }; viewAdmin(); window.scrollTo(0, 0); }
    }));
    box.querySelectorAll("[data-rm]").forEach(x => x.addEventListener("click", () => {
      const row = x.closest(".rrow");
      row.innerHTML = `<div><b>${esc(L.adConfirm(x.dataset.name))}</b></div><div class="acts"><button type="button" class="linkish" data-yes>${L.adYes}</button><button type="button" class="linkish" data-no>${L.adNo}</button></div>`;
      row.querySelector("[data-no]").addEventListener("click", loadOverview);
      row.querySelector("[data-yes]").addEventListener("click", async () => { await api("", { action: "remove-user", id: x.dataset.rm }).catch(() => {}); loadOverview(); });
    }));
  }

  // Wood lots visible to this person; admin sees all, filtered by the chosen workshop.
  async function loadLots() {
    const { status, data } = await api("lots=1").catch(() => ({ status: 0, data: {} }));
    who.lots = status === 200 ? data.lots : [];
  }
  const lotsForWs = wsId => (who.lots || []).filter(l => !who.admin || !wsId || !l.workshopId || l.workshopId === wsId);
  // The "which wood" part of the batch forms. st has .lots (numbers) and .origin.
  function woodPicker(st, wsId) {
    const L = t(), mine = lotsForWs(wsId);
    const shown = mine.filter(l => l.status !== "used" || st.lots.includes(l.n));
    const unknown = st.lots.filter(n => !mine.some(l => l.n === n));
    return `<div class="q"><span>${L.qLot}</span>
        ${shown.length || unknown.length ? `<div class="chips lots">${shown.map(l => `<button type="button" class="chip lotchip" data-lot="${l.n}" aria-pressed="${st.lots.includes(l.n)}"><b>${lotNo(l.n)}</b><span>${esc(l.name)}</span></button>`).join("")}${unknown.map(n => `<button type="button" class="chip lotchip" data-lot="${n}" aria-pressed="true"><b>${lotNo(n)}</b></button>`).join("")}</div>` : `<p class="fine">${L.lotNone} <a class="linkish" href="${BASE}/lots" data-go="lots">${L.lotNew}</a></p>`}
        <div class="lot-type"><input type="text" id="lotIn" inputmode="numeric" autocomplete="off" placeholder="${L.lotTypePh}" aria-label="${L.lotTypePh}"><button type="button" class="btn ghost" id="lotAdd">${L.lotAdd}</button></div>
        <p class="msg bad" id="lotMsg" role="status"></p></div>
      ${st.lots.length ? "" : `<details class="byhand" ${st.origin ? "open" : ""}><summary>${L.byHand}</summary>
        <div class="chips" style="margin-top:10px">${["house", "bridge", "boat", "other"].map(o => `<button type="button" class="chip" data-o="${o}" aria-pressed="${o === st.origin}">${ICONS[o]}${L["o_" + o]}</button>`).join("")}</div></details>`}`;
  }
  function bindWood(st, wsId, sync, rerender) {
    const L = t();
    app.querySelectorAll("[data-lot]").forEach(b => b.addEventListener("click", () => {
      sync(); const n = Number(b.dataset.lot);
      st.lots = st.lots.includes(n) ? st.lots.filter(x => x !== n) : [...st.lots, n]; rerender();
    }));
    app.querySelectorAll("[data-o]").forEach(b => b.addEventListener("click", () => { sync(); st.origin = st.origin === b.dataset.o ? "" : b.dataset.o; rerender(); }));
    const add = () => {
      const n = parseInt(String($("#lotIn").value).replace(/\D/g, ""), 10);
      if (!n) return;
      if (!lotsForWs(wsId).some(l => l.n === n)) { $("#lotMsg").textContent = L.lotNo(lotNo(n)); return; }
      sync(); if (!st.lots.includes(n)) st.lots = [...st.lots, n]; rerender();
    };
    $("#lotAdd").addEventListener("click", add);
    $("#lotIn").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); add(); } });
  }

  async function viewFactory(langOnly) {
    const L = t();
    document.title = L.newBatch + " · Another Life Passport";
    if (!langOnly) {
      const me = await api("me=1").catch(() => ({ data: {} }));
      if (!me.data.staff) return go("login");
      who = me.data; showNav();
      if (who.admin) who.workshops = ((await api("users=1").catch(() => ({ data: {} }))).data.workshops) || [];
      await loadLots();
    }
    form = form || { model: "", origin: "", region: "", maker: "", qty: "", kg: "", workshopId: "", lots: [] };
    form.lots = form.lots || [];
    const wsList = who.admin ? who.workshops || [] : [];
    if (wsList.length === 1 && !form.workshopId) form.workshopId = wsList[0].id;
    const res = form.result;
    app.innerHTML = `
      <section class="pagehead"><h1>${L.navNew}</h1><p class="fine">${L.navNewD}</p></section>
      <section id="toFinish" hidden>
        <span class="k">${L.toFinish}</span>
        <p class="fine">${L.toFinishP}</p>
        <div class="recent" id="drafts"></div>
      </section>
      <section>
        ${who.workshop ? `<p class="fine">${esc(who.workshop)}</p>` : ""}
        <div id="fWrap" ${res ? "hidden" : ""}>
          <form class="form" id="fForm" novalidate>
            <div class="q"><span>${L.q1}</span><div class="chips">${MODELS.map(m => `<button type="button" class="chip" data-m="${esc(m)}" aria-pressed="${m === form.model}">${esc(m)}</button>`).join("")}</div></div>
            ${wsList.length ? `<div class="q"><span>${L.qWs}</span><div class="chips">${wsList.map(w => `<button type="button" class="chip" data-w="${esc(w.id)}" aria-pressed="${w.id === form.workshopId}">${esc(w.name)}</button>`).join("")}</div></div>` : ""}
            <label class="q"><span>${L.qN}</span><input type="number" id="fQty" min="1" max="999" inputmode="numeric" value="${esc(form.qty)}"></label>
            <p class="fine note">${L.woodLater}</p>
            ${woodPicker(form, form.workshopId)}
            ${form.lots.length ? `<p class="fine">${L.lotFromTag}</p><input type="hidden" id="fRegion" value="${esc(form.region)}">` : `<label class="q"><span>${L.q3}</span><input type="text" id="fRegion" maxlength="60" placeholder="${L.q3ph}" value="${esc(form.region)}"></label>`}
            <label class="q"><span>${L.q4}</span><input type="text" id="fMaker" maxlength="60" value="${esc(form.maker)}"></label>
            <label class="q"><span>${L.q5}</span><input type="number" id="fKg" min="0" step="0.1" inputmode="decimal" value="${esc(form.kg)}"></label>
            <div class="q"><span>${L.qPh}</span><small class="fine">${L.qPhHint}</small>
              <label class="photo-pick"><input type="file" id="fPhotos" accept="image/*" multiple><span>${form.files && form.files.length ? L.phSel(form.files.length) : L.phPick}</span></label></div>
            <div class="auto"><span>${L.dateLbl}</span><span>${dateStr(new Date().toISOString())}</span></div>
            <button class="btn" type="submit" id="fBtn">${form.origin || form.lots.length ? L.create : L.createDraft}</button>
            <p class="msg bad" id="fMsg" role="status"></p>
          </form>
        </div>
        ${res ? `<div class="label-out">
          <span class="k">${L.engrave}</span>
          <div class="plate">${qrSvg(res.code, false)}<span class="serial">${esc(res.code)}</span></div>
          <img class="engrave-prev" src="${plateUrl(res.code, true)}" alt="${esc(res.code)}" width="100" height="45">
          <p class="fine">${L.same(res.qty)}</p>
          ${res.status === "draft" ? `<p class="note">${L.draftRes}</p><a class="btn" href="${BASE}/edit/${res.code}" data-go="edit/${res.code}">${L.finish}</a>` : ""}
          <div class="before staff-ph" id="resPh">${(res.photos || []).map(id => `<figure><img src="${photoUrl(res.code, id)}" alt=""><button type="button" class="linkish" data-rm="${id}">${L.phRemove}</button></figure>`).join("")}</div>
          <p class="msg bad" id="phMsg" role="status">${form.photoErr ? L.phErr : ""}</p>
          ${(res.photos || []).length < 6 ? `<label class="photo-pick"><input type="file" id="moreP" accept="image/*" multiple><span>${L.phAdd}</span></label>` : `<p class="fine">${L.phFull}</p>`}
          <button class="btn" type="button" id="dl">${L.dl}</button>
          <a class="btn ghost" href="${BASE}/${res.code}" data-go="${res.code}">${L.view}</a>
          <button class="btn ghost" type="button" id="nextB">${L.next}</button>
        </div>` : ""}
      </section>
      <section>
        <span class="k">${L.recent}</span>
        <div class="recent" id="recent"><p class="fine" style="padding:12px 0">${L.loading}</p></div>
      </section>`;

    form.photoErr = false;

    if (res) {
      $("#dl").addEventListener("click", () => downloadSvg(res.code));
      $("#nextB").addEventListener("click", () => { form = { model: form.model, origin: "", region: "", maker: form.maker, qty: "", kg: form.kg, workshopId: form.workshopId, lots: form.lots }; viewFactory(true); });
      const more = $("#moreP");
      if (more) more.addEventListener("change", async () => { await uploadPhotos(res, [...more.files]); viewFactory(true); });
      app.querySelectorAll("[data-rm]").forEach(btn => btn.addEventListener("click", async () => {
        btn.disabled = true;
        const { status, data } = await api("", { action: "photo-remove", code: res.code, id: btn.dataset.rm }).catch(() => ({ status: 0, data: {} }));
        if (status === 200) { form.result = data.batch; cache[res.code] = data.batch; }
        viewFactory(true);
      }));
    } else {
      const sync = () => { form.region = $("#fRegion").value; form.maker = $("#fMaker").value; form.qty = $("#fQty").value; form.kg = $("#fKg").value; };
      $("#fPhotos").addEventListener("change", e => { sync(); form.files = [...(form.files || []), ...e.target.files].slice(0, 6); viewFactory(true); });
      app.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => { sync(); form.model = b.dataset.m; viewFactory(true); }));
      bindWood(form, form.workshopId, sync, () => viewFactory(true));
      app.querySelectorAll("[data-w]").forEach(b => b.addEventListener("click", () => { sync(); form.workshopId = b.dataset.w; form.lots = form.lots.filter(n => lotsForWs(b.dataset.w).some(l => l.n === n)); viewFactory(true); }));
      $("#fForm").addEventListener("submit", async e => {
        e.preventDefault(); sync();
        const msg = $("#fMsg"); msg.textContent = "";
        if (!form.model) return (msg.textContent = L.err_model);
        const qty = parseInt(form.qty, 10);
        if (!(qty >= 1 && qty <= 999)) return (msg.textContent = L.err_qty);
        if (wsList.length && !form.workshopId) return (msg.textContent = L.qWs);
        const btn = $("#fBtn"); btn.disabled = true; btn.textContent = L.creating;
        const { status, data } = await api("", { action: "create", model: form.model, origin: form.lots.length ? "" : form.origin, region: form.lots.length ? "" : form.region, maker: form.maker, qty, kg: form.kg, workshopId: form.workshopId, lots: form.lots }).catch(() => ({ status: 0, data: {} }));
        btn.disabled = false; btn.textContent = L.create;
        if (status === 201) {
          form.result = data.batch; cache[data.batch.code] = data.batch;
          if (form.files && form.files.length) { btn.disabled = true; await uploadPhotos(form.result, form.files, btn); form.files = []; }
          return viewFactory(true);
        }
        if (status === 401) return go("login");
        msg.textContent = L["err_" + String(data.error).replace(/-/g, "_")] || L.err_other;
      });
    }
    loadRecent();
  }

  // Upload photos one by one to a batch; keeps form.result up to date.
  async function uploadPhotos(batch, files, btn) {
    const L = t();
    let failed = false;
    files = files.slice(0, Math.max(0, 6 - (batch.photos || []).length));
    for (let i = 0; i < files.length; i++) {
      const msg = btn || $("#phMsg"); if (msg) msg.textContent = L.phUp(i + 1, files.length);
      const small = await shrinkPhoto(files[i]);
      const image = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1] || ""); fr.onerror = () => r(""); fr.readAsDataURL(small); });
      const { status, data } = await api("", { action: "photo", code: batch.code, image }).catch(() => ({ status: 0, data: {} }));
      if (status === 201) { if (form && form.result && form.result.code === batch.code) form.result = data.batch; cache[batch.code] = data.batch; batch = data.batch; } else failed = true;
    }
    if (btn) { btn.disabled = false; btn.textContent = L.create; }
    if (failed && form) form.photoErr = true;
    return !failed;
  }

  async function loadRecent() {
    const L = t(), box = $("#recent");
    const { status, data } = await api("list=1").catch(() => ({ status: 0, data: {} }));
    if (!box) return;
    if (status !== 200) { box.innerHTML = `<p class="fine" style="padding:12px 0">${L.lkErr}</p>`; return; }
    const drafts = data.batches.filter(b => b.status === "draft"), done = data.batches.filter(b => b.status !== "draft");
    const row = (b, draft) => `<div class="rrow"><div><b>${esc(b.code)}</b>${draft ? ` <span class="tag">${L.stDraft}</span>` : ""}<br><small>${esc(b.model)} · ${b.qty} ${L.pcs} · ${dateStr(b.made)}${b.createdBy ? ` · ${L.by} ${esc(b.createdBy)}` : ""}</small></div>
      <div class="acts"><button type="button" class="linkish" data-dl="${esc(b.code)}">SVG</button>${draft
        ? `<a class="linkish" href="${BASE}/edit/${esc(b.code)}" data-go="edit/${esc(b.code)}">${L.fillIn}</a>`
        : `<a class="linkish" href="${BASE}/edit/${esc(b.code)}" data-go="edit/${esc(b.code)}">${L.edT}</a><a class="linkish" href="${BASE}/${esc(b.code)}" data-go="${esc(b.code)}">${L.view}</a>`}</div></div>`;
    const dbox = $("#drafts");
    if (dbox && drafts.length) { $("#toFinish").hidden = false; dbox.innerHTML = drafts.map(b => row(b, true)).join(""); }
    box.innerHTML = done.length ? done.map(b => row(b, false)).join("") : `<p class="fine" style="padding:12px 0">${L.none}</p>`;
    app.querySelectorAll("[data-dl]").forEach(b => b.addEventListener("click", () => downloadSvg(b.dataset.dl)));
  }

  // Fill in or correct a batch. Workshop staff: the wood details. Admin: everything.
  let edit = null;
  async function viewEdit(code, langOnly) {
    const L = t();
    document.title = L.edT + " · Another Life Passport";
    if (!langOnly || !edit || edit.b.code !== code) {
      app.innerHTML = `<section><p class="fine">${L.loading}</p></section>`;
      const me = (await api("me=1").catch(() => ({ data: {} }))).data;
      if (!me.staff) return go("login");
      who = me; showNav();
      const { status, data } = await api("staff=" + encodeURIComponent(code)).catch(() => ({ status: 0, data: {} }));
      if (status === 401) return go("login");
      if (status !== 200) { app.innerHTML = `<section><span class="k">${L.edT}</span><p class="msg bad">${status === 404 ? L.edNone : L.lkErr}</p><a class="btn ghost" href="${BASE}/factory" data-go="factory">${L.edBack}</a></section>`; return; }
      const ws = me.admin ? ((await api("users=1").catch(() => ({ data: {} }))).data.workshops || []) : [];
      await loadLots();
      const b = data.batch;
      edit = { b, ws, msg: "", f: { model: b.model, qty: String(b.qty), workshopId: b.workshopId || "", origin: (b.lots || []).length ? "" : b.origin, region: (b.lots || []).length ? "" : b.region, maker: b.maker, kg: b.kg == null ? "" : String(b.kg), lots: [...(b.lots || [])] } };
    }
    const { b, f, ws } = edit;
    const back = who.admin ? "admin" : "factory";
    app.innerHTML = `
      <section>
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px"><span class="k">${L.edT}</span><a class="staff" href="${BASE}/${back}" data-go="${back}">${L.edBack}</a></div>
        <h1 class="code-h">${esc(b.code)}</h1>
        <p class="note ${b.status === "draft" ? "" : "ok"}">${b.status === "draft" ? L.edDraft : L.edDone}</p>
        <div class="label-out" style="margin-top:0"><div class="plate">${qrSvg(b.code, false)}<span class="serial">${esc(b.code)}</span></div>
          <img class="engrave-prev" src="${plateUrl(b.code, true)}" alt="${esc(b.code)}" width="100" height="45">
          <div class="two-btn"><button class="btn ghost" type="button" id="dl">${L.dl}</button><a class="btn ghost" href="${BASE}/${b.code}" data-go="${b.code}">${L.view}</a></div></div>
        <form class="form" id="eForm" novalidate>
          ${who.admin ? `<div class="q"><span>${L.q1}</span><div class="chips">${MODELS.map(m => `<button type="button" class="chip" data-m="${esc(m)}" aria-pressed="${m === f.model}">${esc(m)}</button>`).join("")}</div></div>
            ${ws.length ? `<div class="q"><span>${L.qWs}</span><div class="chips">${ws.map(w => `<button type="button" class="chip" data-w="${esc(w.id)}" aria-pressed="${w.id === f.workshopId}">${esc(w.name)}</button>`).join("")}</div></div>` : ""}
            <label class="q"><span>${L.qN}</span><input type="number" id="eQty" min="1" max="999" inputmode="numeric" value="${esc(f.qty)}"></label>`
          : `<div class="auto"><span>${esc(b.model)}</span><span>${b.qty} ${L.pcs}</span></div>`}
          ${woodPicker(f, f.workshopId)}
          ${f.lots.length ? `<p class="fine">${L.lotFromTag}</p><input type="hidden" id="eRegion" value="${esc(f.region)}">` : `<label class="q"><span>${L.q3}</span><input type="text" id="eRegion" maxlength="60" placeholder="${L.q3ph}" value="${esc(f.region)}"></label>`}
          <label class="q"><span>${L.q4}</span><input type="text" id="eMaker" maxlength="60" value="${esc(f.maker)}"></label>
          <label class="q"><span>${L.q5}</span><input type="number" id="eKg" min="0" step="0.1" inputmode="decimal" value="${esc(f.kg)}"></label>
          <button class="btn" type="submit" id="eBtn">${L.edSave}</button>
          <p class="msg ${edit.msg === L.edSaved ? "" : "bad"}" id="eMsg" role="status">${esc(edit.msg)}</p>
        </form>
      </section>
      <section>
        <span class="k">${L.edPh}</span>
        <small class="fine">${L.qPhHint}</small>
        <div class="before staff-ph" id="ePh">${(b.photos || []).map(id => `<figure><img src="${photoUrl(b.code, id)}" alt=""><button type="button" class="linkish" data-rm="${id}">${L.phRemove}</button></figure>`).join("")}</div>
        <p class="msg" id="phMsg" role="status"></p>
        ${(b.photos || []).length < 6 ? `<label class="photo-pick"><input type="file" id="eMore" accept="image/*" multiple><span>${L.phAdd}</span></label>` : `<p class="fine">${L.phFull}</p>`}
      </section>`;
    edit.msg = "";
    const sync = () => {
      f.region = $("#eRegion").value; f.maker = $("#eMaker").value; f.kg = $("#eKg").value;
      if ($("#eQty")) f.qty = $("#eQty").value;
    };
    const fresh = nb => { edit.b = nb; cache[nb.code] = nb; };
    $("#dl").addEventListener("click", () => downloadSvg(b.code));
    bindWood(f, f.workshopId, sync, () => viewEdit(code, true));
    app.querySelectorAll("[data-m]").forEach(x => x.addEventListener("click", () => { sync(); f.model = x.dataset.m; viewEdit(code, true); }));
    app.querySelectorAll("[data-w]").forEach(x => x.addEventListener("click", () => { sync(); f.workshopId = x.dataset.w; viewEdit(code, true); }));
    $("#eForm").addEventListener("submit", async e => {
      e.preventDefault(); sync();
      const btn = $("#eBtn"); btn.disabled = true; btn.textContent = L.edSaving;
      const body = { action: "update", code: b.code, origin: f.lots.length ? "" : f.origin, region: f.lots.length ? "" : f.region, maker: f.maker, kg: f.kg, lots: f.lots };
      if (who.admin) Object.assign(body, { model: f.model, qty: parseInt(f.qty, 10), workshopId: f.workshopId });
      const { status, data } = await api("", body).catch(() => ({ status: 0, data: {} }));
      if (status === 401) return go("login");
      if (status === 200) { fresh(data.batch); edit.msg = L.edSaved; } else edit.msg = L["err_" + String(data.error).replace(/-/g, "_")] || L.err_other;
      viewEdit(code, true);
    });
    const more = $("#eMore");
    if (more) more.addEventListener("change", async () => { sync(); await uploadPhotos(edit.b, [...more.files]); if (cache[b.code]) edit.b = { ...edit.b, photos: cache[b.code].photos }; viewEdit(code, true); });
    app.querySelectorAll("[data-rm]").forEach(x => x.addEventListener("click", async () => {
      x.disabled = true; sync();
      const { status, data } = await api("", { action: "photo-remove", code: b.code, id: x.dataset.rm }).catch(() => ({ status: 0, data: {} }));
      if (status === 200) fresh(data.batch);
      viewEdit(code, true);
    }));
  }

  // ---------- wood lots
  let lotState = { showUsed: false, form: null, edit: null };
  const today = () => new Date().toISOString().slice(0, 10);
  function lotFields(f, ws, isNew) {
    const L = t();
    return `${ws.length ? `<div class="q"><span>${L.qWs}</span><div class="chips">${ws.map(w => `<button type="button" class="chip" data-lw="${esc(w.id)}" aria-pressed="${w.id === f.workshopId}">${esc(w.name)}</button>`).join("")}</div></div>` : ""}
      <div class="q"><span>${L.lotSrc}</span><div class="chips">${["house", "bridge", "boat", "other"].map(o => `<button type="button" class="chip" data-lo="${o}" aria-pressed="${o === f.origin}">${ICONS[o]}${L["o_" + o]}</button>`).join("")}</div></div>
      <label class="q"><span>${L.lotPlace}</span><input type="text" id="lPlace" maxlength="80" placeholder="${L.lotPlacePh}" value="${esc(f.place)}"></label>
      <label class="q"><span>${L.lotRegion}</span><input type="text" id="lRegion" maxlength="60" placeholder="${L.lotRegionPh}" value="${esc(f.region)}"></label>
      ${isNew ? "" : `<label class="q"><span>${L.lotName}</span><input type="text" id="lName" maxlength="40" placeholder="${L.lotNamePh}" value="${esc(f.name)}"></label>`}
      <label class="q"><span>${L.lotArrived}</span><input type="date" id="lArrived" value="${esc(f.arrived)}"></label>
      <label class="q"><span>${L.lotVolume}</span><input type="text" id="lVolume" maxlength="30" value="${esc(f.volume)}"></label>
      <label class="q"><span>${L.lotSupplier}</span><input type="text" id="lSupplier" maxlength="80" value="${esc(f.supplier)}"></label>
      <div class="q"><span>${L.lotGps}</span><input type="text" id="lGps" maxlength="80" value="${esc(f.gps)}"><button type="button" class="btn ghost" id="lGpsBtn" style="margin-top:8px">${L.lotGpsBtn}</button></div>
      <label class="q"><span>${L.lotNotes}</span><textarea id="lNotes" rows="3" maxlength="1000">${esc(f.notes)}</textarea></label>`;
  }
  function bindLotFields(f, rerender) {
    const sync = () => { ["place", "region", "arrived", "volume", "supplier", "gps", "notes", "name"].forEach(k => { const el = $("#l" + k[0].toUpperCase() + k.slice(1)); if (el) f[k] = el.value; }); };
    app.querySelectorAll("[data-lo]").forEach(b => b.addEventListener("click", () => { sync(); f.origin = b.dataset.lo; rerender(); }));
    app.querySelectorAll("[data-lw]").forEach(b => b.addEventListener("click", () => { sync(); f.workshopId = b.dataset.lw; rerender(); }));
    $("#lGpsBtn").addEventListener("click", () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(p => { $("#lGps").value = `${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`; }, () => {}, { enableHighAccuracy: true, timeout: 15000 });
    });
    return sync;
  }
  const lotBody = f => ({ origin: f.origin, place: f.place, region: f.region, arrived: f.arrived, volume: f.volume, supplier: f.supplier, gps: f.gps, notes: f.notes });

  async function viewLots(langOnly) {
    const L = t();
    document.title = L.lotsT + " · Another Life Passport";
    if (!langOnly || !lotState.form) {
      app.innerHTML = `<section><p class="fine">${L.loading}</p></section>`;
      const me = (await api("me=1").catch(() => ({ data: {} }))).data;
      if (!me.staff) return go("login");
      who = me; showNav();
      if (who.admin) who.workshops = ((await api("users=1").catch(() => ({ data: {} }))).data.workshops) || [];
      await loadLots();
      lotState.form = lotState.form || { origin: "", place: "", region: "", arrived: today(), volume: "", supplier: "", gps: "", notes: "", workshopId: "", files: [] };
    }
    const f = lotState.form, ws = who.admin ? who.workshops || [] : [];
    if (ws.length === 1 && !f.workshopId) f.workshopId = ws[0].id;
    const lots = who.lots || [], open = lots.filter(l => l.status !== "used"), used = lots.filter(l => l.status === "used");
    const row = l => `<div class="rrow lotrow"><a class="lotnum" href="${BASE}/lot/${l.n}" data-go="lot/${l.n}">${lotNo(l.n)}</a><div><b>${esc(l.name)}</b><br><small>${esc(L["o_" + l.origin] || "")}${l.arrived ? ` · ${dateStr(l.arrived)}` : ""}${l.workshop && who.admin ? ` · ${esc(l.workshop)}` : ""}${l.usedBy.length ? ` · ${L.lotIn(l.usedBy.length)}` : ""}</small></div>
      <div class="acts"><a class="linkish" href="${BASE}/lot/${l.n}/tag" data-go="lot/${l.n}/tag">${L.lotPrint}</a><a class="linkish" href="${BASE}/lot/${l.n}" data-go="lot/${l.n}">${L.lotEdit}</a></div></div>`;
    app.innerHTML = `
      <section>

        <h1>${L.navLots}</h1>
        <p class="lead">${L.lotsP}</p>
        <div class="recent">${open.length ? open.map(row).join("") : `<p class="fine" style="padding:12px 0">${L.lotNone}</p>`}</div>
        ${used.length ? (lotState.showUsed ? `<div class="recent used">${used.map(row).join("")}</div>` : `<button type="button" class="linkish" id="showUsed" style="margin-top:12px">${L.lotShowUsed(used.length)}</button>`) : ""}
      </section>
      <section>
        <span class="k">${L.lotNew}</span>
        <p class="fine">${L.lotNewP}</p>
        <form class="form" id="lForm" novalidate>
          ${lotFields(f, ws, true)}
          <div class="q"><span>${L.lotPhotos}</span><label class="photo-pick"><input type="file" id="lPhotos" accept="image/*" multiple><span>${f.files.length ? L.phSel(f.files.length) : L.phPick}</span></label></div>
          <button class="btn" type="submit" id="lBtn">${L.lotCreate}</button>
          <p class="msg bad" id="lMsg" role="status"></p>
        </form>
      </section>`;
    const su = $("#showUsed"); if (su) su.addEventListener("click", () => { lotState.showUsed = true; viewLots(true); });
    const sync = bindLotFields(f, () => viewLots(true));
    $("#lPhotos").addEventListener("change", e => { sync(); f.files = [...f.files, ...e.target.files].slice(0, 12); viewLots(true); });
    $("#lForm").addEventListener("submit", async e => {
      e.preventDefault(); sync();
      if (!f.origin) return ($("#lMsg").textContent = L.err_origin_lot);
      if (ws.length && !f.workshopId) return ($("#lMsg").textContent = L.qWs);
      const btn = $("#lBtn"); btn.disabled = true; btn.textContent = L.creating;
      const { status, data } = await api("", { action: "add-lot", ...lotBody(f), workshopId: f.workshopId }).catch(() => ({ status: 0, data: {} }));
      if (status !== 201) { btn.disabled = false; btn.textContent = L.lotCreate; $("#lMsg").textContent = status === 401 ? L.err_auth : L.err_other; return; }
      const n = data.lot.n;
      for (let i = 0; i < f.files.length; i++) {
        btn.textContent = L.phUp(i + 1, f.files.length);
        const image = await toB64(await shrinkPhoto(f.files[i]));
        await api("", { action: "lot-photo", n, image }).catch(() => {});
      }
      lotState.form = null;
      go(`lot/${n}/tag`);
    });
  }

  const toB64 = file => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1] || ""); fr.onerror = () => r(""); fr.readAsDataURL(file); });

  async function viewLot(n, langOnly) {
    const L = t();
    document.title = `LOT ${lotNo(n)} · Another Life Passport`;
    if (!langOnly || !lotState.edit || lotState.edit.lot.n !== n) {
      app.innerHTML = `<section><p class="fine">${L.loading}</p></section>`;
      const me = (await api("me=1").catch(() => ({ data: {} }))).data;
      // The QR on the plate and on the wood stack is /LOT/<n>: visitors get the wood's public passport, staff the lot page.
      if (!me.staff) return viewLotPassport(n);
      who = me; showNav();
      const { status, data } = await api("lot=" + n).catch(() => ({ status: 0, data: {} }));
      if (status !== 200) { app.innerHTML = `<section><span class="k">${L.lotsT}</span><p class="msg bad">${status === 404 ? L.lotNotFound : L.lkErr}</p><a class="btn ghost" href="${BASE}/lots" data-go="lots">${L.lotsT}</a></section>`; return; }
      const ws = me.admin ? ((await api("users=1").catch(() => ({ data: {} }))).data.workshops || []) : [];
      const l = data.lot;
      lotState.edit = { lot: l, batches: data.batches, plates: data.plates || [], ws, msg: "", mmsg: "", m: matForm(l.material), f: { origin: l.origin, place: l.place, region: l.region, arrived: l.arrived, volume: l.volume, supplier: l.supplier, gps: l.gps, notes: l.notes, name: l.name, workshopId: l.workshopId || "" } };
    }
    const E = lotState.edit, l = E.lot, f = E.f;
    app.innerHTML = `
      <section>
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px"><span class="k">${L.lotsT}</span><a class="staff" href="${BASE}/lots" data-go="lots">${L.edBack}</a></div>
        <div class="lot-head"><span class="lotnum big">${lotNo(l.n)}</span><div><h1 style="margin:0">${esc(l.name)}</h1><span class="tag ${l.status === "used" ? "" : "ok"}">${l.status === "used" ? L.lotUsed : L.lotOpen}</span></div></div>
        <div class="two-btn" style="margin-top:18px"><a class="btn" href="${BASE}/lot/${l.n}/tag" data-go="lot/${l.n}/tag">${L.lotPrint}</a><button class="btn ghost" type="button" id="lStatus">${l.status === "used" ? L.lotMarkOpen : L.lotMarkUsed}</button></div>
        <form class="form" id="lForm" novalidate style="margin-top:24px">
          ${lotFields(f, E.ws, false)}
          <label class="check"><input type="checkbox" id="lPub" ${l.publicPhotos ? "checked" : ""}><span>${L.lotPubPh}</span></label>
          <button class="btn" type="submit" id="lBtn">${L.edSave}</button>
          <p class="msg ${E.msg === L.lotSaved ? "" : "bad"}" id="lMsg" role="status">${esc(E.msg)}</p>
        </form>
      </section>
      ${matSection(E)}
      ${docsSection(E)}
      <section>
        <span class="k">${L.lotPhotos}</span>
        <div class="before staff-ph">${l.photos.map(id => `<figure><img src="${lotPhotoUrl(l.n, id)}" alt=""><button type="button" class="linkish" data-rm="${id}">${L.phRemove}</button></figure>`).join("")}</div>
        <p class="msg" id="phMsg" role="status"></p>
        ${l.photos.length < 12 ? `<label class="photo-pick"><input type="file" id="lMore" accept="image/*" multiple><span>${L.phAdd}</span></label>` : ""}
      </section>
      ${(E.plates || []).length ? `<section>
        <span class="k">${L.lotPlates}</span>
        <div class="recent">${(E.plates || []).length ? E.plates.map(p => `<div class="rrow"><div><a class="linkish" href="${BASE}/plate/${p.code}" data-go="plate/${p.code}"><b>${esc(p.code)}</b></a> ${stTag(p.status)}<br><small>${p.linked ? dateStr(p.linked) : ""}${p.linkedBy ? ` · ${esc(p.linkedBy)}` : ""}</small></div></div>`).join("") : `<p class="fine" style="padding:12px 0">${L.lotNoB}</p>`}</div>
      </section>` : ""}
      ${E.batches.length ? `<section>
        <span class="k">${L.lotBatches}</span>
        <div class="recent">${E.batches.length ? E.batches.map(b => `<div class="rrow"><div><b>${esc(b.code)}</b><br><small>${esc(b.model)} · ${b.qty} ${L.pcs} · ${dateStr(b.made)}</small></div><div class="acts"><a class="linkish" href="${BASE}/edit/${esc(b.code)}" data-go="edit/${esc(b.code)}">${L.edT}</a></div></div>`).join("") : `<p class="fine" style="padding:12px 0">${L.lotNoB}</p>`}</div>
      </section>` : ""}`;
    E.msg = ""; E.mmsg = "";
    bindMaterial(E, n);
    const sync = bindLotFields(f, () => viewLot(n, true));
    const save = async extra => {
      sync();
      const body = { action: "update-lot", n: l.n, ...lotBody(f), name: f.name, publicPhotos: $("#lPub").checked, ...extra };
      if (who.admin) body.workshopId = f.workshopId;
      const { status, data } = await api("", body).catch(() => ({ status: 0, data: {} }));
      if (status === 200) { E.lot = { ...data.lot, usedBy: l.usedBy }; E.f.name = data.lot.name; E.msg = L.lotSaved; } else E.msg = L.err_other;
      viewLot(n, true);
    };
    $("#lForm").addEventListener("submit", e => { e.preventDefault(); save({}); });
    $("#lStatus").addEventListener("click", () => save({ status: l.status === "used" ? "open" : "used" }));
    const more = $("#lMore");
    if (more) more.addEventListener("change", async () => {
      sync(); const files = [...more.files].slice(0, 12 - l.photos.length);
      for (let i = 0; i < files.length; i++) {
        $("#phMsg").textContent = L.phUp(i + 1, files.length);
        const { status, data } = await api("", { action: "lot-photo", n: l.n, image: await toB64(await shrinkPhoto(files[i])) }).catch(() => ({ status: 0, data: {} }));
        if (status === 201) E.lot = { ...data.lot, usedBy: l.usedBy };
      }
      viewLot(n, true);
    });
    app.querySelectorAll("[data-rm]").forEach(x => x.addEventListener("click", async () => {
      x.disabled = true; sync();
      const { status, data } = await api("", { action: "lot-photo-remove", n: l.n, id: x.dataset.rm }).catch(() => ({ status: 0, data: {} }));
      if (status === 200) E.lot = { ...data.lot, usedBy: l.usedBy };
      viewLot(n, true);
    }));
  }

  // ---------- material record: internal details, piece schedule, sources, documents
  const MAT_FIELDS = [["described", "mDescribed"], ["species", "mSpecies"], ["previousUse", "mPrevUse"], ["recoveryArea", "mArea"], ["supplyRoute", "mRoute"], ["purchase", "mPurchase"], ["dimensions", "mDims"]];
  const fmtVol = v => (Math.round(v * 1e5) / 1e5).toFixed(5);
  const pieceVol = p => p.t * p.w * p.l / 1e9;
  const piecesText = ps => (ps || []).map(p => [p.ref, p.t, p.w, p.l].join("\t")).join("\n");
  function parsePieces(text) {
    const pieces = []; let bad = 0;
    String(text || "").split(/\r?\n/).forEach((line, i) => {
      if (!line.trim()) return;
      const nums = line.split(/[\t;, ]+/).map(x => x.trim()).filter(Boolean);
      const vals = nums.filter(x => /^\d+(\.\d+)?$/.test(x)).map(Number);
      if (vals.length >= 4) pieces.push({ ref: String(vals[0]), t: vals[1], w: vals[2], l: vals[3] });
      else if (vals.length === 3) pieces.push({ ref: String(pieces.length + 1), t: vals[0], w: vals[1], l: vals[2] });
      else if (/\d/.test(line) && !/[a-z]{3,}/i.test(line)) bad++; // headings and totals are skipped quietly
    });
    return { pieces, bad };
  }
  function matForm(m) {
    m = m || {};
    const f = {}; MAT_FIELDS.forEach(([k]) => { f[k] = m[k] || ""; });
    Object.assign(f, { limits: m.limits || "", extTitle: m.extTitle || "", extUrl: m.extUrl || "", extVersion: m.extVersion || "", extIssued: m.extIssued || "",
      sources: (m.sources || []).map(x => [x.title, x.date, x.supports].filter((v, i) => v || i < 2).join(" | ")).join("\n"),
      pieces: piecesText(m.pieces) });
    return f;
  }
  function matSection(E) {
    const L = t(), f = E.m, ps = parsePieces(f.pieces).pieces, total = ps.reduce((a, p) => a + pieceVol(p), 0);
    return `<section class="matrec">
        <span class="k">${L.matK}</span>
        <p class="fine">${L.matP}</p>
        <form class="form" id="mForm" novalidate>
          ${MAT_FIELDS.map(([k, lab]) => `<label class="q"><span>${L[lab]}</span><input type="text" data-mf="${k}" maxlength="300" value="${esc(f[k])}"></label>`).join("")}
          <label class="q"><span>${L.mLimits}</span><textarea data-mf="limits" rows="4" maxlength="4000">${esc(f.limits)}</textarea></label>
          <div class="mgrid">
            <label class="q"><span>${L.mExtT}</span><input type="text" data-mf="extTitle" maxlength="200" value="${esc(f.extTitle)}"></label>
            <label class="q"><span>${L.mExtU}</span><input type="text" data-mf="extUrl" maxlength="400" value="${esc(f.extUrl)}"></label>
            <label class="q"><span>${L.mExtV}</span><input type="text" data-mf="extVersion" maxlength="40" value="${esc(f.extVersion)}"></label>
            <label class="q"><span>${L.mExtD}</span><input type="date" data-mf="extIssued" value="${esc(f.extIssued)}"></label>
          </div>
          <label class="q"><span>${L.mSources}</span><textarea data-mf="sources" rows="4" class="mono">${esc(f.sources)}</textarea></label>
          <div class="q"><span>${L.mPieces}</span>
            <p class="msum">${ps.length ? L.mPiecesSum(ps.length, fmtVol(total)) : L.mPiecesNone}</p>
            ${ps.length ? `<details><summary>${L.mShow}</summary><div class="ab-wrap"><table class="ptable"><thead><tr>${L.mCols.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${ps.map(p => `<tr><td>${esc(p.ref)}</td><td>${p.t}</td><td>${p.w}</td><td>${p.l}</td><td>${fmtVol(pieceVol(p))}</td></tr>`).join("")}<tr class="tot"><td>Total</td><td></td><td></td><td></td><td>${fmtVol(total)}</td></tr></tbody></table></div></details>` : ""}
            <small class="fine">${L.mPaste}</small>
            <textarea data-mf="pieces" rows="6" class="mono" spellcheck="false">${esc(f.pieces)}</textarea></div>
          <button class="btn" type="submit" id="mBtn">${L.mSave}</button>
          <p class="msg ${E.mmsg && E.mmsg.ok ? "" : "bad"}" id="mMsg" role="status">${esc(E.mmsg ? E.mmsg.text : "")}</p>
        </form>
      </section>`;
  }
  function docsSection(E) {
    const L = t(), l = E.lot, docs = l.docs || [];
    const kb = b => b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1e3)) + " kB";
    return `<section>
        <span class="k">${L.docsK}</span>
        <p class="fine">${L.docsP}</p>
        <div class="recent">${docs.length ? docs.map(d => `<div class="rrow"><div><b class="docname">${esc(d.name)}</b><br><small>${kb(d.size)} · ${dateStr(d.added)}${d.addedBy ? ` · ${esc(d.addedBy)}` : ""}${d.note ? ` · ${esc(d.note)}` : ""}</small></div>
          <div class="acts"><a class="linkish" target="_blank" rel="noopener" href="${API}?ldoc=${l.n}/${d.id}">${L.docOpen}</a><a class="linkish" href="${API}?ldoc=${l.n}/${d.id}&download=1">${L.docDl}</a><button type="button" class="linkish" data-drm="${d.id}">${L.phRemove}</button></div></div>`).join("") : `<p class="fine" style="padding:12px 0">${L.docsNone}</p>`}</div>
        <label class="q" style="margin-top:12px"><span>${L.docNote}</span><input type="text" id="docNote" maxlength="300"></label>
        <label class="photo-pick" style="margin-top:10px"><input type="file" id="docIn" accept="application/pdf,image/*" multiple><span>${L.docAdd}</span></label>
        <p class="msg" id="docMsg" role="status"></p>
      </section>`;
  }
  function bindMaterial(E, n) {
    const L = t();
    const sync = () => app.querySelectorAll("[data-mf]").forEach(el => { E.m[el.dataset.mf] = el.value; });
    $("#mForm").addEventListener("submit", async e => {
      e.preventDefault(); sync();
      const f = E.m, { pieces, bad } = parsePieces(f.pieces);
      const sources = String(f.sources || "").split(/\r?\n/).map(x => x.split("|").map(y => y.trim())).filter(x => x[0]).map(([title, date, ...rest]) => ({ title, date: date || "", supports: rest.join(" | ") }));
      const material = { limits: f.limits, extTitle: f.extTitle, extUrl: f.extUrl, extVersion: f.extVersion, extIssued: f.extIssued, sources, pieces };
      MAT_FIELDS.forEach(([k]) => { material[k] = f[k]; });
      const btn = $("#mBtn"); btn.disabled = true; btn.textContent = L.edSaving;
      const { status, data } = await api("", { action: "update-lot", n: E.lot.n, material }).catch(() => ({ status: 0, data: {} }));
      if (status === 200) { E.lot = { ...data.lot, usedBy: E.lot.usedBy }; E.m = matForm(data.lot.material); E.mmsg = { ok: true, text: L.mSaved + (bad ? " " + L.mBadLines(bad) : "") }; }
      else E.mmsg = { ok: false, text: data.error === "url" ? L.mExtU + "?" : L.err_other };
      viewLot(n, true);
    });
    const inp = $("#docIn");
    inp.addEventListener("change", async () => {
      sync();
      const files = [...inp.files], msg = $("#docMsg"), note = $("#docNote").value;
      for (let i = 0; i < files.length; i++) {
        let file = files[i];
        msg.className = "msg"; msg.textContent = L.docUp(i + 1, files.length);
        if (!/^(application\/pdf|image\/)/.test(file.type)) { msg.className = "msg bad"; msg.textContent = L.docBadType; continue; }
        if (file.size > 4e6 && /^image\//.test(file.type)) file = await shrinkPhoto(file);
        if (file.size > 4e6) { msg.className = "msg bad"; msg.textContent = L.docBig; continue; }
        const { status, data } = await api("", { action: "lot-doc", n: E.lot.n, name: files[i].name, note, data: await toB64(file) }).catch(() => ({ status: 0, data: {} }));
        if (status === 201) E.lot = { ...data.lot, usedBy: E.lot.usedBy };
        else { msg.className = "msg bad"; msg.textContent = L.err_other; return; }
      }
      viewLot(n, true);
    });
    app.querySelectorAll("[data-drm]").forEach(x => x.addEventListener("click", async () => {
      x.disabled = true; sync();
      const { status, data } = await api("", { action: "lot-doc-remove", n: E.lot.n, id: x.dataset.drm }).catch(() => ({ status: 0, data: {} }));
      if (status === 200) E.lot = { ...data.lot, usedBy: E.lot.usedBy };
      viewLot(n, true);
    }));
  }

  // A4 tag for the wood stack: the number is what matters, readable from a distance and without a phone.
  async function viewTag(n) {
    const L = t();
    app.innerHTML = `<section><p class="fine">${L.loading}</p></section>`;
    const { status, data } = await api("lot=" + n).catch(() => ({ status: 0, data: {} }));
    if (status === 401) return go("login");
    if (status !== 200) { app.innerHTML = `<section><p class="msg bad">${L.lotNotFound}</p></section>`; return; }
    const l = data.lot;
    document.title = `LOT ${lotNo(l.n)} · ${l.name}`;
    const q = qrcode(0, "M"); q.addData(`HTTPS://${PUBLIC_HOST}/LOT/${l.n}`, "Alphanumeric"); q.make();
    const mc = q.getModuleCount(); let d = ""; for (let r = 0; r < mc; r++) for (let c = 0; c < mc; c++) if (q.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
    const qr = `<svg viewBox="0 0 ${mc + 4} ${mc + 4}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
    const src = { house: ["Rumah tua", "Old house"], bridge: ["Jembatan", "Bridge"], boat: ["Perahu", "Boat"], other: ["Lainnya", "Other"] }[l.origin] || ["", ""];
    app.innerHTML = `
      <section class="noprint">
        <span class="k">${L.lotsT}</span>
        <p class="lead">${L.tagTitle}</p>
        <div class="two-btn"><button class="btn" type="button" id="doPrint">${L.tagPrint}</button><a class="btn ghost" href="${BASE}/lot/${l.n}" data-go="lot/${l.n}">${L.tagBack}</a></div>
      </section>
      <div class="woodtag">
        <div class="wt-top"><span>ANOTHER — LIFE</span><span>LOT KAYU · WOOD LOT</span></div>
        <div class="wt-lot">LOT</div>
        <div class="wt-num">${lotNo(l.n)}</div>
        <div class="wt-name">${esc(l.name)}</div>
        <div class="wt-rows">
          <div><span>Asal · Source</span><b>${esc(src[0])} · ${esc(src[1])}</b></div>
          <div><span>Tempat · Place</span><b>${esc([l.place, l.region].filter(Boolean).join(", ") || "–")}</b></div>
          <div><span>Tiba · Arrived</span><b>${l.arrived ? esc(l.arrived.split("-").reverse().join(".")) : "–"}</b></div>
          ${l.workshop ? `<div><span>Bengkel · Workshop</span><b>${esc(l.workshop)}</b></div>` : ""}
        </div>
        <div class="wt-foot">
          <p><b>Saat membuat furnitur dari kayu ini, sebutkan: LOT ${lotNo(l.n)}</b><br>When you make furniture from this wood, say: LOT ${lotNo(l.n)}</p>
          <div class="wt-qr">${qr}</div>
        </div>
      </div>`;
    $("#doPrint").addEventListener("click", () => window.print());
  }

  // ---------- download everything: a ZIP made in the browser (spreadsheets, full data, photos)
  function crc32(buf) {
    const tb = crc32.t || (crc32.t = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
    let c = -1; for (let i = 0; i < buf.length; i++) c = tb[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0;
  }
  function makeZip(files) {
    const te = new TextEncoder(), chunks = [], central = []; let off = 0;
    for (const f of files) {
      // f.packed: the same bytes deflated (method 8); otherwise stored as they are.
      const name = te.encode(f.name), raw = f.data, data = f.packed || raw, crc = crc32(raw), method = f.packed ? 8 : 0;
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, method, true);
      h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, raw.length, true);
      h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      chunks.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, method, true);
      c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, raw.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    }
    const csize = central.reduce((n, a) => n + a.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
    return new Blob([...chunks, ...central, new Uint8Array(e.buffer)], { type: "application/zip" });
  }
  const csv = rows => "﻿" + rows.map(r => r.map(v => { const x = v == null ? "" : String(v); return /[",\n;]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; }).join(",")).join("\r\n");
  async function downloadEverything() {
    const L = t(), msg = $("#dlMsg"), btn = $("#dlAll");
    btn.disabled = true; msg.textContent = L.loading;
    const { status, data } = await api("export=1").catch(() => ({ status: 0, data: {} }));
    if (status !== 200) { msg.textContent = L.lkErr; btn.disabled = false; return; }
    const te = new TextEncoder(), files = [];
    const site = `https://${PUBLIC_HOST.toLowerCase()}`;
    files.push({ name: "data.json", data: te.encode(JSON.stringify(data, null, 1)) });
    files.push({ name: "batches.csv", data: te.encode(csv([["Code", "Status", "Product", "Pieces", "Wood lots", "Wood source", "Area", "Maker", "Weight kg", "Workshop", "Created", "Created by", "Completed", "Updated", "Updated by", "Photos", "Passport"],
      ...data.batches.map(b => [b.code, b.status, b.model, b.qty, (b.lotInfo || []).map(l => l.label).join(" "), b.origin, b.region, b.maker, b.kg, b.workshop, b.made, b.createdBy, b.completed, b.updated, b.updatedBy, (b.photos || []).length, `${site}/${b.code}`])])) });
    files.push({ name: "plates.csv", data: te.encode(csv([["Plate", "Status", "Wood lots", "Not sure", "Workshop", "Code made", "Linked", "Linked by", "Approved", "Approved by", "Photos", "Passport"],
      ...(data.plates || []).map(p => [p.code, p.status, (p.lotInfo || []).map(l => l.label).join(" "), p.unsure ? "yes" : "", p.workshop, p.made, p.linked, p.linkedBy, p.approved, p.approvedBy, (p.photos || []).length, `${site}/${p.code}`])])) });
    files.push({ name: "wood-lots.csv", data: te.encode(csv([["Lot", "Name", "Status", "Source", "Place", "Region", "Supplier", "Arrived", "Volume", "Source location", "Workshop", "Used in batches", "Notes", "Created", "Created by", "Photos"],
      ...data.lots.map(l => [l.label, l.name, l.status, l.origin, l.place, l.region, l.supplier, l.arrived, l.volume, l.gps, l.workshop, (l.usedBy || []).join(" "), l.notes, l.created, l.createdBy, (l.photos || []).length])])) });
    files.push({ name: "wood-lot-pieces.csv", data: te.encode(csv([["Lot", "Piece", "Thickness mm", "Width mm", "Length mm", "Volume m3"],
      ...data.lots.flatMap(l => ((l.material || {}).pieces || []).map(p => [l.label, p.ref, p.t, p.w, p.l, fmtVol(pieceVol(p))]))])) });
    const photos = [...data.lots.flatMap(l => (l.docs || []).map(d => ({ url: `${API}?ldoc=${l.n}/${d.id}`, name: `documents/LOT-${lotNo(l.n)}/${d.id}-${d.name}` }))),
      ...data.batches.flatMap(b => (b.photos || []).map(id => ({ url: photoUrl(b.code, id), name: `photos/batches/${b.code}/${id}.jpg` }))),
      ...(data.plates || []).flatMap(p => (p.photos || []).map(id => ({ url: photoUrl(p.code, id), name: `photos/plates/${p.code}/${id}.jpg` }))),
      ...data.lots.flatMap(l => (l.photos || []).map(id => ({ url: lotPhotoUrl(l.n, id), name: `photos/wood-lots/LOT-${lotNo(l.n)}/${id}.jpg` })))];
    for (let i = 0; i < photos.length; i++) {
      msg.textContent = L.dlBusy(i + 1, photos.length);
      try { const r = await fetch(photos[i].url, { credentials: "same-origin" }); if (r.ok) files.push({ name: photos[i].name, data: new Uint8Array(await r.arrayBuffer()) }); } catch (e) {}
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(makeZip(files)); a.download = `another-life-passport-${data.exported.slice(0, 10)}.zip`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    msg.textContent = L.dlDone; btn.disabled = false;
  }

  async function viewLotPassport(n) {
    const L = t();
    app.innerHTML = `<section><p class="fine">${L.loading}</p></section>`;
    const { status, data } = await api("lotpass=" + n).catch(() => ({ status: 0, data: {} }));
    if (status !== 200) return notFound(status === 404 ? L.lkNone : L.lkErr);
    cache[data.plate.code] = data.plate;
    return viewPassport(data.plate.code);
  }

  async function viewPassport(code) {
    const L = t();
    let b = code === "TEST" ? TEST_BATCH : cache[code];
    if (!b) {
      const p = parseAny(code);
      if (p.error) return notFound(p.error === "check" ? L.lkBad : L.lkFmt);
      app.innerHTML = `<section><p class="fine">${L.loading}</p></section>`;
      const { status, data } = await api("code=" + encodeURIComponent(p.code)).catch(() => ({ status: 0, data: {} }));
      if (status !== 200) return notFound(status === 404 ? L.lkNone : L.lkErr);
      b = data.plate || data.batch;
      if (b.status !== "blank" && b.status !== "waiting") cache[code] = b;
    }
    const plate = b.kind === "plate";
    if (plate && (b.status === "blank" || b.status === "waiting")) {
      // Workshop staff scan a plate with the phone camera: a plate that isn't public yet opens the link screen.
      const me = (await api("me=1").catch(() => ({ data: {} }))).data;
      if (me.staff) { who = me; history.replaceState(null, "", `${BASE}/plate/${b.code}`); return render(); }
      return platePending(b);
    }
    if (code === "TEST") { $("#banner").textContent = L.testBanner; $("#banner").hidden = false; }
    document.title = plate ? `${L.passport} · ${b.code} · Another Life Passport` : `${b.model} · ${b.code} · Another Life Passport`;
    const by = (b.maker || "").trim(), reg = (b.region || "").trim();
    const origins = plate ? (b.origins || []) : [b.origin];
    const draft = plate ? b.unsure || !origins.length : b.status === "draft" || !b.origin;
    const lives = draft ? [
      ["tree", L.l1h, L.s1, ""],
      ["house", L.dS2h, L.dS2, ""],
      ["work", L.l3h, L.dS3, ""],
      ["now", L.l4h, L.s4, "now"]
    ] : [
      ["tree", L.l1h, L.s1, ""],
      ...origins.map((o, i) => [o, L.l2h[o], L.s2[o] + (reg && i === 0 ? ` · ${reg}` : ""), ""]),
      ["work", L.l3h, L.s3(by, b.made ? dateStr(b.made) : ""), ""],
      ["now", L.l4h, L.s4, "now"]
    ];
    const photos = (b.photos || []).slice(0, 6);
    const total = LEGS.reduce((a, c) => a + c, 0);
    const hasKg = !draft && b.kg != null && b.kg > 0;
    let rings = ""; for (let i = 1; i <= 20; i++) { const r = 6 + i * 6.6 + (i % 3) * 1.2; rings += `<circle cx="150" cy="150" r="${r.toFixed(1)}" style="animation-delay:${(i * .05).toFixed(2)}s;opacity:${(1 - i * .028).toFixed(2)}"></circle>`; }
    app.innerHTML = `
      <section>
        <span class="k">${L.passport} · ${esc(b.code)}</span>
        <svg class="rings" viewBox="0 0 300 300" aria-hidden="true">${rings}<circle class="core" cx="150" cy="150" r="5"></circle></svg>
        <span class="k">${plate ? L.pLook : `${L.look} ${esc(b.model)}`}</span>
        <h1>${L.h1}</h1>
        <p class="lead">${esc(plate ? (draft ? `${L.pLeadUnsure} ${L.pUnsure}` : L.pLead(origins.map(o => L.oPhrase[o]).join(` ${L.and} `))) : draft ? L.dLead(b.model) : L.lead(b.model, L.oPhrase[b.origin]))}</p>
      </section>
      <section>
        <span class="k">${L.livesK}</span>
        <p class="h2">${esc(plate ? L.pStarted : L.started(b.model))}</p>
        <div>${lives.map((l, i) => `<div class="life ${l[3]}" style="animation-delay:${.15 + i * .2}s">${ICONS[l[0]] || ICONS.other}<div><h3>${esc(l[1])}</h3><p>${esc(l[2])}</p></div></div>`).join("")}</div>
      </section>
      ${photos.length ? `<section>
        <span class="k">${esc(plate ? L.pBefore : L.beforeK(b.model))}</span>
        <div class="before">${photos.map(id => `<a href="${photoUrl(b.code, id)}" target="_blank" rel="noopener"><img src="${photoUrl(b.code, id)}" alt="${esc(plate ? L.pBefore : L.beforeK(b.model))}" loading="lazy"></a>`).join("")}</div>
      </section>` : ""}
      ${plate && (b.events || []).length ? `<section>
        <span class="k">${L.pSince}</span>
        <div class="recent">${b.events.map(e => `<div class="rrow"><div><b>${esc(e.text)}</b><br><small>${dateStr(e.at)}</small></div></div>`).join("")}</div>
      </section>` : ""}
      <section>
        <span class="k">${L.journeyK}</span>
        <p class="h2">${L.journeyT}</p>
        <svg class="map" viewBox="0 0 400 190" role="img" aria-label="${L.journeyT}">
          <path class="land" d="M28 84c22-8 48-6 70-2 26 4 48 2 74 4 28 2 54 6 80 10 20 3 38 6 52 14 6 4 4 12-2 16-16 8-40 6-62 4-30-2-58-6-88-8-28-2-56-2-82-6-18-3-36-6-46-14-6-6-4-14 4-18z"/>
          <path class="land" d="M232 84c14-4 32-4 44 0 4 2 2 6-2 8-12 3-30 3-42 0-4-2-4-6 0-8z"/>
          <path class="land" d="M326 108c8-4 20-4 28 0 8 4 10 12 4 18-6 5-16 6-24 4-8-2-12-8-12-14 0-3 2-6 4-8z"/>
          <text x="58" y="70">JAKARTA</text><text x="150" y="150">JAVA</text><text x="338" y="146">BALI</text><text class="sea" x="296" y="170">BALI STRAIT</text>
          <path class="road" d="M66 88 C 110 96, 160 100, 210 106 S 290 116, 314 118"/>
          <path class="ferry" d="M314 118 L 328 116"/>
          <path class="road" d="M328 116 C 334 120, 340 124, 346 124"/>
          <path id="pAll" fill="none" stroke="none" d="M66 88 C 110 96, 160 100, 210 106 S 290 116, 314 118 L 328 116 C 334 120, 340 124, 346 124"/>
          <circle class="pin" cx="66" cy="88" r="5.5"/><circle class="pin2" cx="346" cy="124" r="5.5"/>
          <g class="truck"><rect x="-7" y="-4" width="9" height="6" rx="1"/><rect x="2" y="-2.5" width="4.5" height="4.5" rx="1"/><animateMotion dur="7s" repeatCount="indefinite" rotate="auto"><mpath href="#pAll"/></animateMotion></g>
        </svg>
      </section>
      <section>
        <span class="k">${L.calcK}</span>
        <div class="stats">
          <div class="stat"><span class="k">${L.distK}</span><b>≈ ${fmt(Math.round(total / 50) * 50, 0)}</b><small>${L.distU}</small></div>
          <div class="stat">${hasKg
            ? `<span class="k">${L.co2K}</span><b>≈ ${fmt(total * TRUCK_PER_TKM * b.kg / 1000, 1)}</b><small>${L.co2U}</small>`
            : `<span class="k">${L.madeK}</span><b>${L.madeV}</b><small>${L.madeU}</small>`}</div>
        </div>
        <div class="legs">${L.legs.map((l, i) => `<div class="leg"><span class="n">${i + 1}</span><span><strong>${l[0]}</strong> · ${l[1]}</span><span class="n">≈ ${fmt(LEGS[i], 0)} km</span></div>`).join("")}</div>
        <p class="fine">${hasKg ? L.noteYes : L.noteNo}</p>
      </section>
      <section>
        <span class="k">${L.flatK}</span>
        <p class="h2">${L.flatT}</p>
        <div class="toggle" role="group" aria-label="${L.flatK}"><button type="button" id="tFlat" aria-pressed="true">${L.flat}</button><button type="button" id="tAsm" aria-pressed="false">${L.asm}</button></div>
        <div class="box flat" id="box" aria-hidden="true">${"<i></i>".repeat(300)}</div>
        <p class="fine">${L.flatNote}</p>
      </section>
      <section class="you">
        <span class="k">${L.youK}</span>
        <p class="h2">${L.youT}</p>
        <ul class="checks">
          ${[L.c1, L.c2, L.c3].map((c, i) => `<li><svg viewBox="0 0 22 22" aria-hidden="true"><path d="M4 11.5l4.5 4.5L18 6.5" style="animation-delay:${.2 + i * .3}s"/></svg><span>${c}</span></li>`).join("")}
        </ul>
        <a class="btn" href="${BASE}/${b.lot ? `lot/${b.lot}` : b.code === "TEST" ? "test" : b.code}/repair" data-go="${b.lot ? `lot/${b.lot}` : b.code === "TEST" ? "test" : b.code}/repair">${L.repair}</a>
        <a class="btn ghost" href="${plate ? SITE + "/collection.html" : productUrl(b.model)}">${esc(plate ? L.pSee : L.seeOn(b.model))}</a>
        <a class="btn ghost" href="${BASE}/" data-go="">${L.another}</a>
      </section>
      <section class="foot"><a class="staff" href="${SITE}">${L.site}</a></section>`;
    const setPack = p => {
      $("#box").className = "box " + p; $("#box").innerHTML = "<i></i>".repeat(p === "flat" ? 300 : 30);
      $("#tFlat").setAttribute("aria-pressed", String(p === "flat")); $("#tAsm").setAttribute("aria-pressed", String(p === "asm"));
    };
    $("#tFlat").addEventListener("click", () => setPack("flat"));
    $("#tAsm").addEventListener("click", () => setPack("asm"));
  }

  // A plate that is made but not public yet: no wood details, just where it stands.
  function platePending(b) {
    const L = t(), blank = b.status === "blank";
    document.title = `${L.passport} · ${b.code} · Another Life Passport`;
    let rings = ""; for (let i = 1; i <= 12; i++) rings += `<circle cx="150" cy="150" r="${(6 + i * 9).toFixed(1)}" style="animation-delay:${(i * .05).toFixed(2)}s;opacity:${(1 - i * .05).toFixed(2)}"></circle>`;
    app.innerHTML = `
      <section>
        <span class="k">${L.passport} · ${esc(b.code)}</span>
        <svg class="rings" viewBox="0 0 300 300" aria-hidden="true">${rings}<circle class="core" cx="150" cy="150" r="5"></circle></svg>
        <h1>${blank ? L.pBlankH : L.pWaitH}</h1>
        <p class="lead">${blank ? L.pBlankP : L.pWaitP}</p>
        <a class="btn ghost" href="${SITE}/collection.html">${L.pSee}</a>
        <a class="btn ghost" href="${BASE}/" data-go="" style="margin-top:10px">${L.another}</a>
      </section>
      <section class="foot"><a class="staff" href="${BASE}/login" data-go="login">${L.staffLink}</a></section>`;
  }

  // Shrink photos on the phone before upload: max 1600 px, JPEG, well under the 8 MB form limit.
  function shrinkPhoto(file) {
    return new Promise(resolve => {
      if (!file || !/^image\//.test(file.type)) return resolve(file);
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, 1600 / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(b => resolve(b ? new File([b], "photo.jpg", { type: "image/jpeg" }) : file), "image/jpeg", 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  async function viewRepair(code, lot) {
    const L = t();
    let b = code === "TEST" ? TEST_BATCH : cache[code];
    if (!b && lot != null) {
      const { status, data } = await api("lotpass=" + lot).catch(() => ({ status: 0, data: {} }));
      if (status !== 200) return notFound(status === 404 ? L.lkNone : L.lkErr);
      b = cache[code] = data.plate;
    }
    if (!b) {
      const p = parseAny(code);
      if (p.error) return notFound(p.error === "check" ? L.lkBad : L.lkFmt);
      const { status, data } = await api("code=" + encodeURIComponent(p.code)).catch(() => ({ status: 0, data: {} }));
      if (status !== 200) return notFound(status === 404 ? L.lkNone : L.lkErr);
      b = cache[code] = data.plate || data.batch;
    }
    if (code === "TEST") { $("#banner").textContent = L.testBanner; $("#banner").hidden = false; }
    document.title = `${L.rpT} · ${b.code} · Another Life Passport`;
    const back = code === "TEST" ? "test" : b.lot ? `lot/${b.lot}` : b.code;
    const issues = [["issue_loose", L.rpLoose], ["issue_broken", L.rpBroken], ["issue_surface", L.rpSurface], ["issue_missing", L.rpMissing], ["issue_other", L.rpOther], ["issue_location", L.rpLocation]];
    app.innerHTML = `
      <section>
        <span class="k">${L.passport} · ${esc(b.code)}${b.model ? ` · ${esc(b.model)}` : ""}</span>
        <h1>${L.rpT}</h1>
        <p class="lead">${L.rpP}</p>
        <form class="form" id="rpForm" name="repair" novalidate>
          <input type="hidden" name="form-name" value="repair">
          <p hidden><label>Leave empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
          <div class="q"><span>${L.rpWhat}</span>
            <div class="checks-list">${issues.map(([n, l]) => `<label class="check"><input type="checkbox" name="${n}" value="yes"><span>${l}</span></label>`).join("")}</div>
            <div class="where">
              <label class="q"><span>${L.rpPlace}</span><input type="text" name="place" maxlength="120"></label>
              <input type="hidden" name="gps" id="rpGps">
              <button type="button" class="btn ghost" id="rpGpsBtn">${L.rpGps}</button>
            </div></div>
          <div class="q"><span>${L.rpPhoto}</span>
            <label class="photo-pick" id="rpPick"><input type="file" id="rpPhoto" accept="image/*"><span id="rpPickTxt">${L.rpPhotoBtn}</span></label>
            <img id="rpPrev" class="photo-prev" alt="" hidden></div>
          <label class="q"><span>${L.rpMsg}</span><textarea name="message" rows="3" maxlength="1500"></textarea></label>
          <label class="q"><span>${L.rpContact}</span><input type="text" name="contact" maxlength="120" autocomplete="email"></label>
          <button class="btn" type="submit" id="rpBtn">${L.rpSend}</button>
          <p class="msg bad" id="rpMsgOut" role="status"></p>
        </form>
      </section>
      <section class="foot"><a class="staff" href="${BASE}/${back}" data-go="${back}">${L.rpBack}</a></section>`;
    let photo = null;
    $("#rpForm").addEventListener("change", () => { $("#rpMsgOut").textContent = ""; });
    $("#rpGpsBtn").addEventListener("click", () => {
      const btn = $("#rpGpsBtn");
      if (!navigator.geolocation) { $("#rpMsgOut").textContent = L.rpGpsNo; return; }
      btn.disabled = true;
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude: la, longitude: lo } = pos.coords;
        $("#rpGps").value = `${la.toFixed(5)},${lo.toFixed(5)} https://maps.google.com/?q=${la.toFixed(5)},${lo.toFixed(5)}`;
        btn.textContent = L.rpGpsOk + " ✓"; btn.disabled = false; $("#rpMsgOut").textContent = "";
      }, () => { btn.disabled = false; $("#rpMsgOut").textContent = L.rpGpsNo; }, { enableHighAccuracy: true, timeout: 15000 });
    });
    $("#rpPhoto").addEventListener("change", async e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      photo = await shrinkPhoto(f);
      const prev = $("#rpPrev"); prev.src = URL.createObjectURL(photo); prev.hidden = false;
      $("#rpPickTxt").textContent = L.rpPhotoChange;
    });
    $("#rpForm").addEventListener("submit", async e => {
      e.preventDefault();
      const form = e.target, out = $("#rpMsgOut");
      const ticked = issues.some(([n]) => form.elements[n].checked);
      if (!ticked && !photo) { out.textContent = L.rpNeed; return; }
      const wrongPlace = form.elements.issue_location.checked;
      if (wrongPlace && !form.elements.place.value.trim() && !$("#rpGps").value) { out.textContent = L.rpNeedPlace; return; }
      if (photo && photo.size > 7.5e6) { out.textContent = L.rpBig; return; }
      const fd = new FormData(form);
      fd.set("code", b.code);
      fd.set("lang", lang);
      fd.set("subject", `${wrongPlace ? "Wrong location" : "Report"} · ${b.code}${b.model ? ` · ${b.model}` : ""}`);
      if (photo) fd.set("photo", photo, photo.name || "repair-photo.jpg");
      const btn = $("#rpBtn"); btn.disabled = true; btn.textContent = L.rpSending; out.textContent = "";
      let ok = false;
      try { const res = await fetch("/passport-app/__forms.html", { method: "POST", body: fd }); ok = res.ok; } catch (err) { ok = false; }
      btn.disabled = false; btn.textContent = L.rpSend;
      if (!ok) { out.textContent = L.rpErr; return; }
      app.innerHTML = `
        <section>
          <span class="k">${L.passport} · ${esc(b.code)}</span>
          <svg class="thanks-mark" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"/><path d="M19 33l9 9 17-19"/></svg>
          <h1>${L.rpThanks}</h1>
          <p class="lead">${L.rpThanksP}</p>
          <a class="btn ghost" href="${BASE}/${back}" data-go="${back}">${L.rpBack}</a>
        </section>`;
      window.scrollTo(0, 0);
    });
  }

  let allBatches = null, abState = { q: "", model: "", month: "", status: "" };
  async function viewBatches(langOnly) {
    const L = t();
    document.title = L.abT + " · Another Life Passport";
    if (!langOnly || !allBatches) {
      app.innerHTML = `<section><p class="fine">${L.loading}</p></section>`;
      const [res, me] = await Promise.all([api("batches=1"), api("me=1")].map(p => p.catch(() => ({ status: 0, data: {} }))));
      const { status, data } = res; who = me.data || who; showNav();
      if (status === 401) return go("login");
      if (status !== 200) { app.innerHTML = `<section><p class="msg bad">${L.lkErr}</p></section>`; return; }
      allBatches = data.batches;
    }
    const months = [...new Set(allBatches.map(b => (b.made || "").slice(0, 7)).filter(Boolean))];
    const monthName = m => new Date(m + "-01").toLocaleDateString(lang === "id" ? "id-ID" : "en-GB", { month: "long", year: "numeric" });
    app.innerHTML = `
      <section>

        <h1>${L.navB}</h1>
        <div class="ab-tools">
          <input type="text" id="abQ" placeholder="${L.abSearch}" value="${esc(abState.q)}" aria-label="${L.abSearch}">
          <select id="abM" aria-label="${L.abAllP}"><option value="">${L.abAllP}</option>${MODELS.map(m => `<option ${m === abState.model ? "selected" : ""}>${esc(m)}</option>`).join("")}</select>
          <select id="abS" aria-label="${L.abAllS}"><option value="">${L.abAllS}</option><option value="draft" ${abState.status === "draft" ? "selected" : ""}>${L.abOnlyD}</option></select>
          <select id="abD" aria-label="${L.abAllM}"><option value="">${L.abAllM}</option>${months.map(m => `<option value="${m}" ${m === abState.month ? "selected" : ""}>${esc(monthName(m))}</option>`).join("")}</select>
        </div>
        <p class="fine" id="abSum"></p>
        <div class="ab-wrap"><table class="ab-table"><thead><tr>${L.abCols.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody id="abBody"></tbody></table></div>
      </section>`;
    const draw = () => {
      const q = abState.q.trim().toLowerCase();
      const rows = allBatches.filter(b => (!abState.model || b.model === abState.model) && (!abState.month || (b.made || "").startsWith(abState.month)) &&
        (!abState.status || b.status === abState.status) &&
        (!q || [b.code, b.region, b.maker, b.createdBy, b.model, b.workshop, ...(b.lotInfo || []).map(l => l.label + " " + l.name)].some(v => String(v || "").toLowerCase().includes(q))));
      const pieces = rows.reduce((n, b) => n + (b.qty || 0), 0);
      $("#abSum").textContent = `${L.abCount(rows.length, allBatches.length)} · ${L.abPieces(pieces)}`;
      $("#abBody").innerHTML = rows.length ? rows.map(b => `<tr>
        <td data-l="${L.abCols[0]}"><a class="ab-code" href="${BASE}/${esc(b.code)}" data-go="${esc(b.code)}">${rows.length <= 300 ? `<span class="ab-qr">${qrSvg(b.code, false)}</span>` : ""}${esc(b.code)}</a></td>
        <td data-l="${L.abCols[1]}">${esc(b.model)}</td>
        <td data-l="${L.abCols[2]}">${b.status === "draft" ? `<a class="tag" href="${BASE}/edit/${esc(b.code)}" data-go="edit/${esc(b.code)}">${L.stDraft} · ${L.fillIn}</a>` : `<a class="linkish" href="${BASE}/edit/${esc(b.code)}" data-go="edit/${esc(b.code)}">${L.stDone}</a>`}</td>
        <td data-l="${L.abCols[3]}">${(b.lotInfo || []).length ? b.lotInfo.map(l => `<a class="linkish" href="${BASE}/lot/${l.n}" data-go="lot/${l.n}">${esc(l.label)}</a>`).join(" ") + `<br><small>${esc(L["o_" + b.origin] || "")}</small>` : esc(L["o_" + b.origin] || b.origin || "–")}</td>
        <td data-l="${L.abCols[4]}">${esc(b.region || "–")}</td><td data-l="${L.abCols[5]}" class="num">${b.qty}</td>
        <td data-l="${L.abCols[6]}">${esc(b.workshop || "–")}</td>
        <td data-l="${L.abCols[7]}">${dateStr(b.made)}</td><td data-l="${L.abCols[8]}">${esc(b.createdBy || b.maker || "–")}</td></tr>`).join("")
        : `<tr><td colspan="9" class="fine">${L.abNone}</td></tr>`;
    };
    $("#abQ").addEventListener("input", e => { abState.q = e.target.value; draw(); });
    $("#abM").addEventListener("change", e => { abState.model = e.target.value; draw(); });
    $("#abD").addEventListener("change", e => { abState.month = e.target.value; draw(); });
    $("#abS").addEventListener("change", e => { abState.status = e.target.value; draw(); });
    draw();
  }

  // ---------- plates (staff)
  const timeStr = iso => new Date(iso).toLocaleString(lang === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const stTag = st => `<span class="tag ${st === "public" ? "ok" : st === "linked" ? "warn" : "mute"}">${esc(t()["st_" + st] || st)}</span>`;
  const woodOf = p => p.unsure ? esc(t().lnUnsure) : (p.lotInfo || []).map(l => `<a class="linkish" href="${BASE}/lot/${l.n}" data-go="lot/${l.n}">${esc(l.label)}</a>`).join(" ") || "–";

  // One plate: link it to the wood, correct it, approve it, add to its story.
  let plateEd = null;
  async function viewPlate(code, langOnly) {
    const L = t();
    document.title = `${code} · Another Life Passport`;
    if (!langOnly || !plateEd || plateEd.p.code !== code) {
      app.innerHTML = `<section><p class="fine">${L.loading}</p></section>`;
      const me = (await api("me=1").catch(() => ({ data: {} }))).data;
      if (!me.staff) return go("login");
      who = me; showNav();
      const pc = parsePlate(code);
      const { status, data } = pc.error ? { status: 400, data: {} } : await api("pstaff=" + encodeURIComponent(pc.code)).catch(() => ({ status: 0, data: {} }));
      if (status === 401) return go("login");
      if (status !== 200) { app.innerHTML = `<section><span class="k">${L.lnT}</span><h1 class="code-h">${esc(code)}</h1><p class="msg bad">${status === 404 ? L.lnNone : status === 400 ? L.lnNotPlate : L.lkErr}</p><a class="btn ghost" href="${BASE}/link" data-go="link">${L.edBack}</a></section>`; return; }
      await loadLots();
      const p = data.plate;
      plateEd = { p, lots: [...(p.lots || [])], unsure: Boolean(p.unsure), files: [], msg: "", ok: false, done: false, reset: false };
    }
    const E = plateEd, p = E.p;
    const back = `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px"><span class="k">${L.plCode}</span><a class="staff" href="${BASE}/${who.admin ? "plates" : "link"}" data-go="${who.admin ? "plates" : "link"}">${L.edBack}</a></div>`;
    if (p.other) {
      app.innerHTML = `<section>${back}<h1 class="code-h">${esc(p.code)}</h1>${stTag(p.status)}<p class="msg bad">${L.lnOther}</p><a class="btn ghost" href="${BASE}/link" data-go="link">${L.lnNext}</a></section>`;
      return;
    }
    if (E.done) {
      app.innerHTML = `<section>${back}<h1 class="code-h">${esc(p.code)}</h1>
        <svg class="thanks-mark" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"/><path d="M19 33l9 9 17-19"/></svg>
        <p class="lead">${p.status === "public" ? L.plApproved : L.lnDone}</p>
        <p class="fine">${L.plWood}: ${woodOf(p)}</p>
        <a class="btn" href="${BASE}/link" data-go="link">${L.lnNext}</a>
        <a class="btn ghost" href="${BASE}/plate/${p.code}" id="pAgain" style="margin-top:10px">${L.edT}</a></section>`;
      $("#pAgain").addEventListener("click", e => { e.preventDefault(); E.done = false; viewPlate(code, true); });
      return;
    }
    const canEdit = who.admin || p.status !== "public";
    const mine = lotsForWs(who.admin ? "" : who.workshopId);
    const shown = mine.filter(l => l.status !== "used" || E.lots.includes(l.n));
    const unknown = E.lots.filter(n => !mine.some(l => l.n === n));
    const note = { blank: L.lnBlankNote, linked: L.lnWaitNote, public: L.lnPubNote }[p.status];
    app.innerHTML = `
      <section>
        ${back}
        <h1 class="code-h">${esc(p.code)}</h1>
        <p>${stTag(p.status)}</p>
        <p class="note ${p.status === "public" ? "ok" : ""}">${note}</p>
        ${canEdit ? `<form class="form" id="pForm" novalidate>
          <div class="q"><span>${L.lnQ}</span>
            ${shown.length || unknown.length ? `<div class="chips lots">${shown.map(l => `<button type="button" class="chip lotchip" data-lot="${l.n}" aria-pressed="${E.lots.includes(l.n)}"><b>${lotNo(l.n)}</b><span>${esc(l.name)}</span></button>`).join("")}${unknown.map(n => `<button type="button" class="chip lotchip" data-lot="${n}" aria-pressed="true"><b>${lotNo(n)}</b></button>`).join("")}</div>`
              : `<p class="fine">${L.lotNone} <a class="linkish" href="${BASE}/lots" data-go="lots">${L.lotNew}</a></p>`}
            <div class="lot-type"><input type="text" id="lotIn" inputmode="numeric" autocomplete="off" placeholder="${L.lotTypePh}" aria-label="${L.lotTypePh}"><button type="button" class="btn ghost" id="lotAdd">${L.lotAdd}</button></div>
            <p class="msg bad" id="lotMsg" role="status"></p>
            <div class="chips"><button type="button" class="chip" id="pUnsure" aria-pressed="${E.unsure}">${L.lnUnsure}</button></div>
            <small class="fine">${L.lnUnsureP}</small>
          </div>
          <div class="q"><span>${L.lnPhoto}</span>
            ${(p.photos || []).length ? `<div class="before staff-ph">${p.photos.map(id => `<figure><img src="${photoUrl(p.code, id)}" alt=""><button type="button" class="linkish" data-rm="${id}">${L.phRemove}</button></figure>`).join("")}</div>` : ""}
            ${(p.photos || []).length < 6 ? `<label class="photo-pick"><input type="file" id="pPhotos" accept="image/*" multiple><span>${E.files.length ? L.phSel(E.files.length) : L.phPick}</span></label>` : `<p class="fine">${L.phFull}</p>`}
          </div>
          <button class="btn" type="submit" id="pBtn">${p.status === "blank" ? L.lnGo : L.lnSave}</button>
          ${who.admin && p.status !== "public" ? `<button class="btn ghost" type="button" id="pBtnPub">${L.plLinkPub}</button>` : ""}
          <p class="msg ${E.ok ? "" : "bad"}" id="pMsg" role="status">${esc(E.msg)}</p>
        </form>` : `<p class="fine">${L.plWood}: ${woodOf(p)}</p><p class="msg">${L.lnPublic}</p>`}
      </section>
      ${who.admin && p.status === "linked" ? `<section>
        <span class="k">${L.toApprove}</span>
        <p class="fine">${L.plWood}: ${woodOf(p)}${p.workshop ? ` · ${esc(p.workshop)}` : ""}</p>
        <button class="btn" type="button" id="pApprove">${L.plApprove}</button>
        <div id="pResetBox" style="margin-top:12px">${E.reset ? `<p class="msg bad">${L.plResetQ}</p><div class="two-btn"><button class="btn ghost" type="button" id="pResetYes">${L.plYes}</button><button class="btn ghost" type="button" id="pResetNo">${L.adNo}</button></div>` : `<button type="button" class="linkish" id="pReset">${L.plReset}</button>`}</div>
      </section>` : ""}
      ${who.admin && p.status === "public" ? `<section>
        <span class="k">${L.plEvent}</span>
        <form class="form inline-add" id="evForm"><label class="q"><span>${L.plEvent}</span><input type="text" id="evIn" maxlength="200" placeholder="${L.plEventPh}" required></label><button class="btn ghost" type="submit">${L.plEventBtn}</button></form>
      </section>` : ""}
      <section>
        <div class="label-out" style="margin-top:0">
          <img class="engrave-prev" src="${plateUrl(p.code, true)}" alt="${esc(p.code)}" width="100" height="45">
          <div class="two-btn"><button class="btn ghost" type="button" id="dl">${L.dl}</button><a class="btn ghost" href="${BASE}/${p.code}" id="pView">${L.view}</a></div>
        </div>
        <div class="recent">
          <div class="rrow"><div><small>${L.plMade}</small><br><b>${timeStr(p.made)}</b></div></div>
          ${p.linked ? `<div class="rrow"><div><small>${L.plLinkedK}</small><br><b>${timeStr(p.linked)}${p.linkedBy ? ` · ${esc(p.linkedBy)}` : ""}</b></div></div>` : ""}
          ${p.workshop ? `<div class="rrow"><div><small>${L.plWs}</small><br><b>${esc(p.workshop)}</b></div></div>` : ""}
          ${p.approved ? `<div class="rrow"><div><small>${L.plApprovedK}</small><br><b>${timeStr(p.approved)}${p.approvedBy ? ` · ${esc(p.approvedBy)}` : ""}</b></div></div>` : ""}
        </div>
      </section>
      <section>
        <span class="k">${L.plHist}</span>
        <div class="recent">${[...(p.log || [])].reverse().map(e => `<div class="rrow"><div><b>${esc(e.text)}</b><br><small>${timeStr(e.at)}${e.by ? ` · ${esc(e.by)}` : ""}</small></div></div>`).join("")}</div>
      </section>`;
    E.msg = ""; E.ok = false;
    const fresh = np => { E.p = np; E.lots = [...(np.lots || [])]; E.unsure = Boolean(np.unsure); };
    const err = d => L["err_" + String(d.error).replace(/-/g, "_")] || L.err_other;
    $("#dl").addEventListener("click", () => downloadSvg(p.code));
    // "View as customer" must show the public page, not jump back here
    $("#pView").addEventListener("click", e => { e.preventDefault(); history.pushState(null, "", `${BASE}/${p.code}`); delete cache[p.code]; if (p.status === "public") render(); else platePending({ code: p.code, status: p.status === "linked" ? "waiting" : "blank" }); });
    if (canEdit) {
      app.querySelectorAll("[data-lot]").forEach(x => x.addEventListener("click", () => { const n = Number(x.dataset.lot); E.unsure = false; E.lots = E.lots.includes(n) ? E.lots.filter(v => v !== n) : [...E.lots, n]; viewPlate(code, true); }));
      $("#pUnsure").addEventListener("click", () => { E.unsure = !E.unsure; if (E.unsure) E.lots = []; viewPlate(code, true); });
      const add = () => {
        const n = parseInt(String($("#lotIn").value).replace(/\D/g, ""), 10); if (!n) return;
        if (!mine.some(l => l.n === n)) { $("#lotMsg").textContent = L.lotNo(lotNo(n)); return; }
        E.unsure = false; if (!E.lots.includes(n)) E.lots = [...E.lots, n]; viewPlate(code, true);
      };
      $("#lotAdd").addEventListener("click", add);
      $("#lotIn").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); add(); } });
      const pick = $("#pPhotos");
      if (pick) pick.addEventListener("change", async () => {
        const files = [...pick.files];
        if (p.status === "blank") { E.files = [...E.files, ...files].slice(0, 6); return viewPlate(code, true); }
        await uploadPlatePhotos(files); viewPlate(code, true);
      });
      app.querySelectorAll("[data-rm]").forEach(x => x.addEventListener("click", async () => {
        x.disabled = true;
        const { status, data } = await api("", { action: "plate-photo-remove", code: p.code, id: x.dataset.rm }).catch(() => ({ status: 0, data: {} }));
        if (status === 200) fresh(data.plate);
        viewPlate(code, true);
      }));
      const save = async approve => {
        if (!E.lots.length && !E.unsure) { $("#pMsg").textContent = L.lnNeed; return; }
        const btn = $("#pBtn"); btn.disabled = true; btn.textContent = L.edSaving;
        const wasBlank = p.status === "blank";
        const { status, data } = await api("", { action: "link-plate", code: p.code, lots: E.lots, unsure: E.unsure, approve }).catch(() => ({ status: 0, data: {} }));
        if (status === 401) return go("login");
        if (status !== 200) { E.msg = err(data); return viewPlate(code, true); }
        fresh(data.plate);
        if (E.files.length) { await uploadPlatePhotos(E.files); E.files = []; }
        if (wasBlank || approve) E.done = true; else { E.msg = L.edSaved; E.ok = true; }
        viewPlate(code, true);
      };
      $("#pForm").addEventListener("submit", e => { e.preventDefault(); save(false); });
      const pub = $("#pBtnPub"); if (pub) pub.addEventListener("click", () => save(true));
    }
    const admin = async (action, extra) => {
      const { status, data } = await api("", { action, code: p.code, ...extra }).catch(() => ({ status: 0, data: {} }));
      if (status === 200) { fresh(data.plate); E.msg = action === "approve-plate" ? L.plApproved : L.edSaved; E.ok = true; } else E.msg = err(data);
      E.reset = false; viewPlate(code, true);
    };
    const ap = $("#pApprove"); if (ap) ap.addEventListener("click", () => { ap.disabled = true; admin("approve-plate"); });
    const rs = $("#pReset"); if (rs) rs.addEventListener("click", () => { E.reset = true; viewPlate(code, true); });
    const ry = $("#pResetYes"); if (ry) ry.addEventListener("click", () => admin("reset-plate"));
    const rn = $("#pResetNo"); if (rn) rn.addEventListener("click", () => { E.reset = false; viewPlate(code, true); });
    const ev = $("#evForm"); if (ev) ev.addEventListener("submit", e => { e.preventDefault(); const text = $("#evIn").value.trim(); if (text.length < 3) return; admin("plate-event", { text }); });
  }
  async function uploadPlatePhotos(files) {
    const L = t(), E = plateEd;
    files = files.slice(0, Math.max(0, 6 - (E.p.photos || []).length));
    for (let i = 0; i < files.length; i++) {
      const m = $("#pMsg"); if (m) { m.className = "msg"; m.textContent = L.phUp(i + 1, files.length); }
      const { status, data } = await api("", { action: "plate-photo", code: E.p.code, image: await toB64(await shrinkPhoto(files[i])) }).catch(() => ({ status: 0, data: {} }));
      if (status === 201) E.p = data.plate;
    }
  }

  // Plates: one code per piece. Batches (one "Make plates" press) work like folders; admin can select plates
  // or whole batches and change the wood lot or product, download engraving files, or delete (kept as a backup).
  let allPlates = null;
  const plState = { q: "", status: "", model: "", lot: "", sort: 0, group: "batch", sel: new Set(), open: {}, made: null, msg: "", mk: { n: 30, lot: null, model: "" }, fmt: "dxf", trash: null, tsel: new Set(), tOpen: false };
  async function viewPlates(langOnly) {
    const L = t();
    document.title = L.navPl + " · Another Life Passport";
    if (!langOnly || !allPlates) {
      app.innerHTML = `<section><p class="fine">${L.loading}</p></section>`;
      const [res, me] = await Promise.all([api("plates=1"), api("me=1")].map(p => p.catch(() => ({ status: 0, data: {} }))));
      who = me.data || who; showNav();
      if (res.status === 401 || !who.staff) return go("login");
      if (res.status !== 200) { app.innerHTML = `<section><p class="msg bad">${L.lkErr}</p></section>`; return; }
      await loadLots();
      allPlates = res.data;
      if (who.admin) { const tr = await api("trash=1").catch(() => ({ status: 0, data: {} })); plState.trash = tr.status === 200 ? tr.data.plates : []; }
      const have = new Set(allPlates.plates.map(p => p.code));
      plState.sel = new Set([...plState.sel].filter(c => have.has(c)));
    }
    const plates = allPlates.plates, made = plState.made, admin = who.admin, S = plState;
    const lots = who.lots || [], openLots = lots.filter(l => l.status !== "used");
    if (S.mk.lot === null) S.mk.lot = openLots.length ? String(openLots[0].n) : ""; // the newest open lot, unless chosen otherwise
    const lotOpt = (l, cur) => `<option value="${l.n}" ${String(cur) === String(l.n) ? "selected" : ""}>${esc(l.label)} · ${esc(l.name)}</option>`;
    const prodOpt = cur => MODELS.map(m => `<option ${m === cur ? "selected" : ""}>${esc(m)}</option>`).join("");
    app.innerHTML = `
      <section>
        <h1>${L.navPl}</h1>
        <p class="fine">${L.plsBlankLeft(allPlates.blank)}</p>
        <p class="msg" role="status">${esc(S.msg)}</p>
      </section>
      ${admin ? `<section>
        <span class="k">${L.plsMake}</span>
        <p class="fine">${L.plsMakeP}</p>
        <form class="form" id="mkForm" novalidate>
          <label class="q"><span>${L.plsCount}</span><input type="number" id="mkN" min="1" max="500" inputmode="numeric" value="${esc(String(S.mk.n))}"></label>
          <label class="q"><span>${L.plsLot}</span><select id="mkLot" class="sel">${openLots.map(l => lotOpt(l, S.mk.lot)).join("")}<option value="" ${S.mk.lot === "" ? "selected" : ""}>${L.plsLotLater}</option></select></label>
          <label class="q"><span>${L.plsProd}</span><select id="mkModel" class="sel"><option value="">${L.plsNoProd}</option>${prodOpt(S.mk.model)}</select></label>
          <button class="btn" type="submit" id="mkBtn">${L.plsBtn}</button>
        </form>
        ${made ? `<div class="label-out"><span class="k">${L.plsMade(made.codes.length)} · ${timeStr(made.set)}</span>
          <button class="btn" type="button" id="mkZip">${L.plsZip}</button><p class="msg" id="mkZipMsg" role="status"></p></div>` : ""}
      </section>
      <section>
        <span class="k">${L.plsSpec}</span>
        <p class="fine">${L.plsSpecP}</p>
        <input type="text" id="specUrl" readonly value="${esc(SPEC_URL)}" aria-label="${L.plsSpec}">
        <div class="three-btn"><button class="btn" type="button" id="specCopy">${L.adCopy}</button>
          <a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(L.plsSpecMsg(SPEC_URL))}">${L.adWa}</a>
          <a class="btn ghost" href="/passport-app/plate-spec.pdf" target="_blank" rel="noopener" download>${L.plsSpecDl}</a></div>
      </section>` : ""}
      <section>
        <div class="ab-tools">
          <input type="text" id="plQ" placeholder="${L.plsSearch}" value="${esc(S.q)}" aria-label="${L.plsSearch}">
          <select id="plS" aria-label="${L.stCol}"><option value="">${L.plsAll}</option>${["blank", "linked", "public"].map(st => `<option value="${st}" ${S.status === st ? "selected" : ""}>${esc(L["st_" + st])}</option>`).join("")}</select>
          <select id="plM" aria-label="${L.plsAllProd}"><option value="">${L.plsAllProd}</option>${prodOpt(S.model)}<option value="-" ${S.model === "-" ? "selected" : ""}>${L.plsNoProd}</option></select>
          <select id="plL" aria-label="${L.plsAllLots}"><option value="">${L.plsAllLots}</option>${lots.map(l => lotOpt(l, S.lot)).join("")}<option value="-" ${S.lot === "-" ? "selected" : ""}>${L.plsNoLot}</option></select>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
          <div class="toggle" role="group" aria-label="${L.plsShow}"><button type="button" data-grp="batch" aria-pressed="${S.group === "batch"}">${L.plsByBatch}</button><button type="button" data-grp="plate" aria-pressed="${S.group === "plate"}">${L.plsByPlate}</button></div>
          ${admin ? `<label class="fine" style="display:flex;gap:8px;align-items:center">${L.fFmt}<select id="plFmt" class="sel" style="width:auto">${["dxf", "eps", "svg"].map(x => `<option value="${x}" ${S.fmt === x ? "selected" : ""}>${x.toUpperCase()}</option>`).join("")}</select></label>` : ""}
          ${S.group === "plate" ? `<select id="plSort" class="sel" style="width:auto">${L.plsSort.map((x, i) => `<option value="${i}" ${S.sort === i ? "selected" : ""}>${x}</option>`).join("")}</select>` : ""}
        </div>
        <p class="fine" id="plSum"></p>
        ${admin ? `<div class="selbar" id="selBar"></div>` : ""}
        <div class="recent" id="plBatches"${S.group === "batch" ? "" : " hidden"}></div>
        <div class="ab-wrap"${S.group === "plate" ? "" : " hidden"}><table class="ab-table"><thead><tr>${admin ? "<th></th>" : ""}${L.plsCols.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody id="plBody"></tbody></table></div>
      </section>
      ${admin ? `<section>
        <span class="k">${L.trT}</span>
        <p class="fine">${L.trP}</p>
        <div id="trBox"></div>
      </section>` : ""}`;
    S.msg = "";
    const lotName = p => (p.lotInfo || []).map(l => l.label).join(" + ");
    const match = p => {
      const q = S.q.trim().toUpperCase().replace(/\s+/g, "");
      return (!S.status || p.status === S.status) && (!S.model || (S.model === "-" ? !p.model : p.model === S.model)) &&
        (!S.lot || (S.lot === "-" ? !(p.lots || []).length : (p.lots || []).map(String).includes(S.lot))) &&
        (!q || p.code.replace("-", "").includes(q.replace("-", "")) || (p.model || "").toUpperCase().replace(/\s+/g, "").includes(q) ||
          (p.lotInfo || []).some(l => l.label.replace(/\s/g, "").includes(q) || String(l.n).includes(q.replace(/\D/g, "") || "x")));
    };
    const batches = (() => {
      const m = new Map();
      plates.forEach(p => { const k = p.set || p.made || p.code; if (!m.has(k)) m.set(k, []); m.get(k).push(p); });
      return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0]));
    })();
    const summary = ps => {
      const count = (list, f) => { const c = {}; list.forEach(p => { const v = f(p); if (v) c[v] = (c[v] || 0) + 1; }); return Object.entries(c).map(([k, n]) => `${n} × ${esc(k)}`).join(", "); };
      return [count(ps, p => p.model), count(ps, lotName), ["blank", "linked", "public"].map(st => [st, ps.filter(p => p.status === st).length]).filter(([, n]) => n).map(([st, n]) => `${n} ${esc(L["st_" + st]).toLowerCase()}`).join(" · ")].filter(Boolean).join("<br>");
    };
    const selBar = () => {
      const bar = $("#selBar"); if (!bar) return;
      const n = S.sel.size, shown = plates.filter(match);
      bar.innerHTML = `<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:baseline"><b>${L.plsSel(n)}</b>
          <button type="button" class="linkish" id="sAll">${L.plsSelShown(shown.length)}</button>${n ? `<button type="button" class="linkish" id="sNone">${L.plsSelNone}</button>` : ""}</div>
        ${n ? `<span class="k">${L.plsEditK}</span>
        <div class="inline-add"><select id="eLot" class="sel"><option value="">${L.plsSetLot}</option>${lots.map(l => lotOpt(l, "")).join("")}<option value="none">${L.plsToBlank}</option></select><button class="btn ghost" type="button" id="eLotGo">${L.plsApply}</button></div>
        <div class="inline-add"><select id="eProd" class="sel"><option value="?">${L.plsSetProd}</option>${MODELS.map(m => `<option>${esc(m)}</option>`).join("")}<option value="">${L.plsNoProd}</option></select><button class="btn ghost" type="button" id="eProdGo">${L.plsApply}</button></div>
        <div class="three-btn"><button class="btn ghost" type="button" id="eZip">${L.plsBatchZip}</button><button class="btn ghost" type="button" id="eShare">${L.shSel(n)}</button><button class="btn ghost danger" type="button" id="eDel">${L.plsDelSel(n)}</button></div>
        <p class="msg" id="eMsg" role="status"></p>` : ""}`;
      $("#sAll").addEventListener("click", () => { shown.forEach(p => S.sel.add(p.code)); draw(); });
      const on = (id, fn) => { const el = $("#" + id); if (el) el.addEventListener("click", fn); };
      on("sNone", () => { S.sel.clear(); draw(); });
      on("eLotGo", () => { const v = $("#eLot").value; if (v) edit({ lot: v }); });
      on("eProdGo", () => { const v = $("#eProd").value; if (v !== "?") edit({ model: v }); });
      on("eZip", () => zipPlates([...S.sel], $("#eZip"), $("#eMsg"), `another-life-plates_selected_${S.sel.size}_${S.fmt}.zip`, S.fmt));
      on("eDel", () => askDelete([...S.sel]));
      on("eShare", () => share([...S.sel]));
    };
    const edit = async change => {
      const codes = [...S.sel];
      const { status, data } = await api("", { action: "edit-plates", codes, ...change }).catch(() => ({ status: 0, data: {} }));
      S.msg = status === 200 ? L.plsEdited(data.done) : L.err_other; allPlates = null; viewPlates();
    };
    const draw = () => {
      const rows = plates.filter(match);
      if (S.group === "batch") {
        const hit = new Set(rows.map(p => p.code));
        const shown = batches.filter(([, ps]) => ps.some(p => hit.has(p.code)));
        $("#plSum").textContent = L.plsBatchesOf(shown.length, batches.length);
        $("#plBatches").innerHTML = shown.length ? shown.map(([k, ps]) => {
          const inB = ps.filter(p => hit.has(p.code)), selN = inB.filter(p => S.sel.has(p.code)).length;
          return `<div class="rrow" style="grid-template-columns:${admin ? "auto " : ""}minmax(0,1fr)">
            ${admin ? `<input type="checkbox" class="cbx" data-bsel="${esc(k)}" ${selN && selN === inB.length ? "checked" : ""} aria-label="${L.plsSelAll}">` : ""}
            <div><b>${esc(L.plsBatch(ps.length, timeStr(ps[0].set || ps[0].made)))}</b>${inB.length < ps.length ? ` <small>(${inB.length} ${L.plsShow.toLowerCase()})</small>` : ""}<br><small>${summary(ps)}</small>
              <div class="acts" style="justify-content:flex-start;margin-top:6px;flex-wrap:wrap"><button type="button" class="linkish" data-bopen="${esc(k)}">${S.open[k] ? L.plsHide : L.plsList}</button>
                ${admin ? `<button type="button" class="linkish" data-bzip="${esc(k)}">${L.plsBatchZip}</button><button type="button" class="linkish" data-bshare="${esc(k)}">${L.shBtn}</button><button type="button" class="linkish" data-bdel="${esc(k)}">${L.plsDelBatch}</button>` : ""}</div>
              <p class="msg" data-bmsg="${esc(k)}" role="status"></p>
              ${S.open[k] ? `<div class="chips" style="margin-top:8px">${inB.slice().sort((a, b) => a.code.localeCompare(b.code)).map(p => `<a class="chip" href="${BASE}/plate/${p.code}" data-go="plate/${p.code}"><b>${esc(p.code)}</b>${p.model ? `<small>${esc(p.model.replace(/^The /, ""))}</small>` : ""}</a>`).join("")}</div>` : ""}
            </div></div>`;
        }).join("") : `<p class="fine" style="padding:12px 0">${L.plsNone}</p>`;
        const byKey = new Map(batches);
        const box = $("#plBatches");
        box.querySelectorAll("[data-bopen]").forEach(b => b.addEventListener("click", () => { S.open[b.dataset.bopen] = !S.open[b.dataset.bopen]; draw(); }));
        box.querySelectorAll("[data-bsel]").forEach(c => c.addEventListener("change", () => { byKey.get(c.dataset.bsel).filter(p => hit.has(p.code)).forEach(p => c.checked ? S.sel.add(p.code) : S.sel.delete(p.code)); draw(); }));
        box.querySelectorAll("[data-bzip]").forEach(b => b.addEventListener("click", () => {
          const ps = byKey.get(b.dataset.bzip), when = ps[0].set || ps[0].made;
          const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(when ? new Date(when) : new Date());
          zipPlates(ps.map(p => p.code), b, box.querySelector(`[data-bmsg="${CSS.escape(b.dataset.bzip)}"]`), `another-life-plates_${day}_${ps.length}_${S.fmt}.zip`, S.fmt);
        }));
        box.querySelectorAll("[data-bshare]").forEach(b => b.addEventListener("click", () => share(byKey.get(b.dataset.bshare).map(p => p.code))));
        box.querySelectorAll("[data-bdel]").forEach(b => b.addEventListener("click", () => askDelete(byKey.get(b.dataset.bdel).map(p => p.code))));
      } else {
        const by = [(a, b) => (b.made || "").localeCompare(a.made || ""), (a, b) => (a.made || "").localeCompare(b.made || ""), () => 0,
          (a, b) => (a.model || "~").localeCompare(b.model || "~"), (a, b) => lotName(a).localeCompare(lotName(b))][S.sort] || (() => 0);
        rows.sort((a, b) => by(a, b) || a.code.localeCompare(b.code));
        $("#plSum").textContent = L.plsOf(rows.length, plates.length);
        $("#plBody").innerHTML = rows.length ? rows.slice(0, 1000).map(p => `<tr>
          ${admin ? `<td><input type="checkbox" class="cbx" data-sel="${esc(p.code)}" ${S.sel.has(p.code) ? "checked" : ""}></td>` : ""}
          <td data-l="${L.plsCols[0]}"><a class="ab-code" href="${BASE}/plate/${p.code}" data-go="plate/${p.code}">${rows.length <= 200 ? `<span class="ab-qr">${qrSvg(p.code, false)}</span>` : ""}${esc(p.code)}</a></td>
          <td data-l="${L.plsCols[1]}">${esc(p.model || "–")}</td>
          <td data-l="${L.plsCols[2]}">${stTag(p.status)}</td>
          <td data-l="${L.plsCols[3]}">${p.status === "blank" ? "–" : woodOf(p)}</td>
          <td data-l="${L.plsCols[4]}">${esc(p.workshop || "–")}</td>
          <td data-l="${L.plsCols[5]}">${dateStr(p.made)}</td></tr>`).join("")
          : `<tr><td colspan="7" class="fine">${L.plsNone}</td></tr>`;
        $("#plBody").querySelectorAll("[data-sel]").forEach(c => c.addEventListener("change", () => { c.checked ? S.sel.add(c.dataset.sel) : S.sel.delete(c.dataset.sel); selBar(); }));
      }
      selBar();
    };
    // A download link for the plate maker: made on the server, shown here to copy or send on WhatsApp.
    const share = async codes => {
      const { status, data } = await api("", { action: "share-plates", codes }).catch(() => ({ status: 0, data: {} }));
      if (status !== 201) { S.msg = L.err_other; return viewPlates(true); }
      const url = `https://${PUBLIC_HOST.toLowerCase()}/files/${data.token}`;
      const box = document.createElement("div");
      box.className = "modal";
      box.innerHTML = `<div class="modal-in" role="dialog" aria-modal="true"><h2>${L.shT}</h2><p class="fine">${L.shP}</p>
        <input type="text" id="shUrl" readonly value="${esc(url)}">
        <div class="two-btn"><button class="btn" type="button" id="shCopy">${L.adCopy}</button><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(L.shMsg(codes.length, url))}">${L.adWa}</a></div>
        <button class="btn ghost" type="button" id="shClose">${L.shClose}</button></div>`;
      document.body.appendChild(box);
      box.querySelector("#shClose").addEventListener("click", () => box.remove());
      box.querySelector("#shCopy").addEventListener("click", async () => {
        const inp = box.querySelector("#shUrl");
        try { await navigator.clipboard.writeText(inp.value); } catch (e) { inp.select(); document.execCommand && document.execCommand("copy"); }
        box.querySelector("#shCopy").textContent = L.adCopied;
      });
    };
    // Deleting asks for the word DELETE, so it never happens by a slip. Deleted plates stay in the backup below.
    const askDelete = codes => {
      if (!codes.length) return;
      const box = document.createElement("div");
      box.className = "modal";
      box.innerHTML = `<div class="modal-in" role="dialog" aria-modal="true"><h2>${esc(L.delT(codes.length))}</h2><p class="fine">${L.delP}</p>
        <input type="text" id="delWord" autocomplete="off" autocapitalize="characters" placeholder="DELETE">
        <div class="two-btn"><button class="btn danger" type="button" id="delGo" disabled>${L.delYes}</button><button class="btn ghost" type="button" id="delNo">${L.delNo}</button></div></div>`;
      document.body.appendChild(box);
      const w = box.querySelector("#delWord"), goB = box.querySelector("#delGo");
      w.focus();
      w.addEventListener("input", () => { goB.disabled = w.value.trim().toUpperCase() !== "DELETE"; });
      box.querySelector("#delNo").addEventListener("click", () => box.remove());
      goB.addEventListener("click", async () => {
        goB.disabled = true; goB.textContent = L.loading;
        const { status, data } = await api("", { action: "delete-plates", codes, confirm: "DELETE" }).catch(() => ({ status: 0, data: {} }));
        box.remove();
        S.msg = status === 200 ? L.delDone(data.done) : L.err_other;
        codes.forEach(c => S.sel.delete(c)); allPlates = null; viewPlates();
      });
    };
    const drawTrash = () => {
      const tb = $("#trBox"); if (!tb) return;
      const tr = S.trash || [];
      if (!tr.length) { tb.innerHTML = `<p class="fine">${L.trNone}</p>`; return; }
      if (!S.tOpen) { tb.innerHTML = `<button type="button" class="btn ghost" id="trOpen">${L.trOpen(tr.length)}</button>`; $("#trOpen").addEventListener("click", () => { S.tOpen = true; drawTrash(); }); return; }
      tb.innerHTML = `<div style="display:flex;gap:16px;flex-wrap:wrap"><button type="button" class="linkish" id="tAll">${L.plsSelAll}</button><button type="button" class="linkish" id="tNone">${L.plsSelNone}</button></div>
        <button class="btn" type="button" id="tGo" ${S.tsel.size ? "" : "disabled"}>${L.trRestore(S.tsel.size)}</button>
        <div class="recent">${tr.map(p => `<label class="rrow" style="grid-template-columns:auto minmax(0,1fr);cursor:pointer"><input type="checkbox" class="cbx" data-t="${esc(p.code)}" ${S.tsel.has(p.code) ? "checked" : ""}>
          <div><b>${esc(p.code)}</b>${p.model ? ` · ${esc(p.model)}` : ""}<br><small>${esc(L.trWhen(dateStr(p.deleted), p.deletedBy))}${lotName(p) ? ` · ${esc(lotName(p))}` : ""}</small></div></label>`).join("")}</div>`;
      tb.querySelectorAll("[data-t]").forEach(c => c.addEventListener("change", () => { c.checked ? S.tsel.add(c.dataset.t) : S.tsel.delete(c.dataset.t); drawTrash(); }));
      $("#tAll").addEventListener("click", () => { tr.forEach(p => S.tsel.add(p.code)); drawTrash(); });
      $("#tNone").addEventListener("click", () => { S.tsel.clear(); drawTrash(); });
      $("#tGo").addEventListener("click", async () => {
        $("#tGo").disabled = true;
        const { status, data } = await api("", { action: "restore-plates", codes: [...S.tsel] }).catch(() => ({ status: 0, data: {} }));
        S.msg = status === 200 ? L.trDone(data.done) : L.err_other; S.tsel.clear(); allPlates = null; viewPlates();
      });
    };
    $("#plQ").addEventListener("input", e => { S.q = e.target.value; draw(); });
    $("#plS").addEventListener("change", e => { S.status = e.target.value; draw(); });
    $("#plM").addEventListener("change", e => { S.model = e.target.value; draw(); });
    $("#plL").addEventListener("change", e => { S.lot = e.target.value; draw(); });
    const pf = $("#plFmt"); if (pf) pf.addEventListener("change", e => { S.fmt = e.target.value; });
    const so = $("#plSort"); if (so) so.addEventListener("change", e => { S.sort = Number(e.target.value); draw(); });
    app.querySelectorAll("[data-grp]").forEach(b => b.addEventListener("click", () => { S.group = b.dataset.grp; viewPlates(true); }));
    draw(); drawTrash();
    const mk = $("#mkForm");
    if (mk) mk.addEventListener("submit", async e => {
      e.preventDefault();
      const count = parseInt($("#mkN").value, 10);
      S.mk = { n: $("#mkN").value, lot: $("#mkLot").value, model: $("#mkModel").value };
      if (!(count >= 1 && count <= 500)) { S.msg = L.err_count; return viewPlates(true); }
      const btn = $("#mkBtn"); btn.disabled = true; btn.textContent = L.creating;
      const { status, data } = await api("", { action: "make-plates", count, lot: S.mk.lot, model: S.mk.model }).catch(() => ({ status: 0, data: {} }));
      if (status === 201) { S.made = data; allPlates = null; return viewPlates(); }
      S.msg = L["err_" + String(data.error)] || L.err_other; viewPlates(true);
    });
    const zb = $("#mkZip"); if (zb) zb.addEventListener("click", () => zipPlates(made.codes, zb, $("#mkZipMsg"), null, S.fmt));
    const sc = $("#specCopy");
    if (sc) sc.addEventListener("click", async () => {
      const inp = $("#specUrl");
      try { await navigator.clipboard.writeText(inp.value); } catch (e) { inp.select(); document.execCommand && document.execCommand("copy"); }
      sc.textContent = L.adCopied;
    });
  }
  // Engraving files for a list of plate codes, in one ZIP.
  async function zipPlates(codes, btn, msg, name, fmt) {
    const L = t(); btn.disabled = true; const files = [];
    for (let i = 0; i < codes.length; i++) {
      msg.textContent = L.dlBusy(i + 1, codes.length);
      try {
        const r = await fetch(plateUrl(codes[i], false, fmt), { credentials: "same-origin" }); if (!r.ok) continue;
        const m = /filename="([^"]+)"/.exec(r.headers.get("content-disposition") || "");
        const data = new Uint8Array(await r.arrayBuffer());
        // Engraving files are text and shrink to about a tenth, so a batch of hundreds stays a small download.
        let packed = null;
        if (typeof CompressionStream === "function") {
          try { packed = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()); } catch (e) { packed = null; }
        }
        files.push({ name: m ? m[1] : `Plate_${codes[i]}_engrave.${fmt || "svg"}`, data, packed });
      } catch (e) {}
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(makeZip(files)); a.download = name || `another-life-plates-${new Date().toISOString().slice(0, 10)}${fmt && fmt !== "svg" ? "_" + fmt : ""}.zip`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    msg.textContent = L.plDone(files.length); btn.disabled = false;
  }

  // The plate maker's page (/files/<token>): no login. Pick a format, download all files as one ZIP, open the spec.
  async function viewFiles(token) {
    const L = t();
    document.title = L.fT + " · Another Life";
    app.innerHTML = `<section><p class="fine">${L.loading}</p></section>`;
    const { status, data } = await api("share=" + encodeURIComponent(token)).catch(() => ({ status: 0, data: {} }));
    if (status !== 200) { app.innerHTML = `<section><span class="k">${L.fT}</span><p class="msg bad">${status === 404 ? L.fNone : L.lkErr}</p></section>`; return; }
    const fmt = viewFiles.fmt || "dxf";
    app.innerHTML = `
      <section>
        <span class="k">ANOTHER — LIFE</span>
        <h1>${L.fT}</h1>
        <p class="lead">${esc(L.fP(data.codes.length))}</p>
      </section>
      <section>
        <span class="k">${L.fFmt}</span>
        <div class="chips">${["dxf", "eps", "svg"].map(x => `<button type="button" class="chip" data-f="${x}" aria-pressed="${x === fmt}">${esc(L.fFmts[x])}</button>`).join("")}</div>
        <button class="btn" type="button" id="fDl">${L.fDl}</button>
        <p class="msg" id="fMsg" role="status"></p>
        <a class="btn ghost" href="/passport-app/plate-spec.pdf" target="_blank" rel="noopener">${L.fSpec}</a>
        <p class="fine">${esc(L.fExp(dateStr(data.expires)))}</p>
      </section>
      <section>
        <div class="chips">${data.codes.map(c => `<span class="chip"><b>${esc(c)}</b></span>`).join("")}</div>
      </section>`;
    app.querySelectorAll("[data-f]").forEach(b => b.addEventListener("click", () => { viewFiles.fmt = b.dataset.f; viewFiles(token); }));
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(data.created));
    $("#fDl").addEventListener("click", () => zipPlates(data.codes, $("#fDl"), $("#fMsg"), `another-life-plates_${day}_${data.codes.length}_${fmt}.zip`, fmt));
  }

  function notFound(message) {
    const L = t();
    app.innerHTML = `<section><span class="k">${PUBLIC_HOST.toLowerCase()}</span><h1>${L.lkT}</h1><p class="msg bad">${esc(message)}</p>
      <a class="btn" href="${BASE}/" data-go="">${L.another}</a></section>`;
  }

  render();
})();
