// Core temple data and page operations.
// Shared between the agent actions (site-actions.js) and the page UI (index.html).

export const DARSHAN_SLOTS = [
  { id: 1, label: 'Slot 1', start: '6:00 am', end: '8:00 am', session: 'Morning' },
  { id: 2, label: 'Slot 2', start: '8:00 am', end: '10:00 am', session: 'Morning' },
  { id: 3, label: 'Slot 3', start: '10:00 am', end: '12:00 pm', session: 'Morning' },
  { id: 4, label: 'Slot 4', start: '4:00 pm', end: '6:00 pm', session: 'Evening' },
  { id: 5, label: 'Slot 5', start: '6:00 pm', end: '8:00 pm', session: 'Evening' }
];

export const DARSHAN_TYPES = {
  free:    { label: 'Free darshan',       fee: 0,   id_proof: false },
  special: { label: 'Special darshan',    fee: 100, id_proof: true  },
  vip:     { label: 'VIP darshan',        fee: 250, id_proof: true  }
};

export const OFFERINGS_CATALOG = [
  { id: 'jasmine',   label: 'Jasmine garland (2 feet)',                                             price: 100 },
  { id: 'marigold',  label: 'Marigold garland (2 feet)',                                            price: 80  },
  { id: 'combo_kit', label: 'Archana combo kit (coconut, banana, flower, vetrilai & pakku)',        price: 180 }
];

export const PRASADAM_CATALOG = [
  { id: 'panchaamirtham', label: 'Panchaamirtham (1 pack)',                                         price: 100 },
  { id: 'laddu',          label: 'Laddu (1 piece)',                                                 price: 80  },
  { id: 'vibhuti',        label: 'Vibhuti (sacred ash packet)',                                     price: 0   },
  { id: 'full_kit',       label: 'Full prasadam kit (panchaamirtham + 2 laddus + vibhuti)',         price: 220 }
];

const SLOT_CAPACITY       = 50;
const ABHISHEKAM_CAPACITY = 20;
const MAX_HOMAM_PER_DAY   = 2;
const MAX_HOMAM_PART      = 6;

const genRef = prefix => prefix + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();

// In-memory state — demo only, cleared on page refresh.
const S = {
  darshan:    [],   // {ref,darshan_type,slot_id,date,visitors,name,contact,cancelled}
  abhishekam: [],   // {ref,date,pilgrims,name,contact,cancelled}
  archana:    [],   // {ref,date,slot_id,names_nakshatras,name,cancelled}
  homam:      [],   // {ref,date,participant_count,participant_names,purpose,name,cancelled}
  offerings:  [],   // {offering_id,quantity}
  prasadam:   []    // {prasadam_id,quantity}
};

const slotTaken   = (date, slot_id) => S.darshan.filter(b => b.date === date && b.slot_id === slot_id && !b.cancelled).reduce((n, b) => n + b.visitors, 0);
const abhTaken    = date => S.abhishekam.filter(b => b.date === date && !b.cancelled).reduce((n, b) => n + b.pilgrims, 0);
const homamTaken  = date => S.homam.filter(b => b.date === date && !b.cancelled).length;

export class TempleApp {
  static get page() { return TemplePage; }
}

const TemplePage = {
  getState(date) {
    const slots = DARSHAN_SLOTS.map(s => ({
      ...s,
      available: date ? Math.max(0, SLOT_CAPACITY - slotTaken(date, s.id)) : null
    }));
    return {
      darshan_types: Object.entries(DARSHAN_TYPES).map(([id, v]) => ({ id, ...v })),
      darshan_slots: slots,
      abhishekam_darshan: {
        time: '5:00 am – 6:00 am', fee_per_person: 500,
        max_pilgrims: ABHISHEKAM_CAPACITY,
        available_spots: date ? Math.max(0, ABHISHEKAM_CAPACITY - abhTaken(date)) : null,
        prasadam_included: 'Full prasadam kit free for each participant'
      },
      puja_catalog: {
        archana: { fee_per_name: 30, combo_kit_auto_added: true, combo_kit_price: 180, note: 'One combo kit per booking, not per name.' },
        homam:   { fee: 2500, allocated_time: '6:00 am – 8:00 am', max_per_day: MAX_HOMAM_PER_DAY, max_participants: MAX_HOMAM_PART, available_today: date ? Math.max(0, MAX_HOMAM_PER_DAY - homamTaken(date)) : null }
      },
      offerings_catalog: OFFERINGS_CATALOG,
      prasadam_catalog: PRASADAM_CATALOG,
      current_offerings: S.offerings,
      current_prasadam:  S.prasadam,
      active_bookings: {
        darshan:    S.darshan.filter(b => !b.cancelled),
        abhishekam: S.abhishekam.filter(b => !b.cancelled),
        archana:    S.archana.filter(b => !b.cancelled),
        homam:      S.homam.filter(b => !b.cancelled)
      },
      today: new Date().toISOString().slice(0, 10),
      note: 'Demo portal: bookings are simulated in page memory only. Cleared on refresh. Nothing is reserved or charged.'
    };
  },

  bookDarshan({ darshan_type, slot_id, date, visitors, name, contact }) {
    if (!DARSHAN_TYPES[darshan_type]) return { ok: false, reason: `Unknown darshan type. Use: free, special or vip.` };
    const slot = DARSHAN_SLOTS.find(s => s.id === slot_id);
    if (!slot) return { ok: false, reason: `Unknown slot id ${slot_id}. Valid: 1 to 5.` };
    if (!visitors || visitors < 1) return { ok: false, reason: 'visitors must be at least 1.' };
    const avail = SLOT_CAPACITY - slotTaken(date, slot_id);
    if (visitors > avail) return { ok: false, reason: `Only ${avail} spots left in ${slot.label} on ${date}.` };
    const type  = DARSHAN_TYPES[darshan_type];
    const total = type.fee * visitors;
    const ref   = genRef('SMT');
    S.darshan.push({ ref, darshan_type, slot_id, date, visitors, name, contact: contact || '', cancelled: false });
    return { ok: true, reference: ref, darshan_type: type.label, slot: `${slot.label} (${slot.start} – ${slot.end})`, date, visitors, total_fee: total > 0 ? `₹${total}` : 'Free', id_proof_required: type.id_proof };
  },

  cancelDarshan({ reference, name }) {
    const b = S.darshan.find(b => b.ref === reference && !b.cancelled);
    if (!b) return { ok: false, reason: `No active darshan booking with reference ${reference}.` };
    if (b.name.toLowerCase() !== name.toLowerCase()) return { ok: false, reason: 'Name does not match the booking.' };
    b.cancelled = true;
    return { ok: true, reference, message: 'Darshan booking cancelled.' };
  },

  checkCancelDarshan(reference, name) {
    const b = S.darshan.find(b => b.ref === reference && !b.cancelled);
    if (!b) return { ok: false, reason: `No active darshan booking with reference ${reference}.` };
    if (b.name.toLowerCase() !== name.toLowerCase()) return { ok: false, reason: 'Name does not match.' };
    const slot = DARSHAN_SLOTS.find(s => s.id === b.slot_id);
    return { ok: true, booking: { reference, type: DARSHAN_TYPES[b.darshan_type]?.label, slot: slot?.label, date: b.date, visitors: b.visitors, name: b.name } };
  },

  bookAbhishekamDarshan({ date, pilgrims, name, contact }) {
    if (!pilgrims || pilgrims < 1) return { ok: false, reason: 'pilgrims must be at least 1.' };
    const avail = ABHISHEKAM_CAPACITY - abhTaken(date);
    if (pilgrims > avail) return { ok: false, reason: `Only ${avail} spots left for Abhishekam Darshan on ${date}.` };
    const ref = genRef('ABH');
    S.abhishekam.push({ ref, date, pilgrims, name, contact: contact || '', cancelled: false });
    return { ok: true, reference: ref, date, pilgrims, time: '5:00 am – 6:00 am', fee_per_person: '₹500', total_fee: `₹${500 * pilgrims}`, prasadam: 'Full prasadam kit included free for each participant', id_proof_required: true };
  },

  cancelAbhishekamDarshan({ reference, name }) {
    const b = S.abhishekam.find(b => b.ref === reference && !b.cancelled);
    if (!b) return { ok: false, reason: `No active Abhishekam Darshan booking with reference ${reference}.` };
    if (b.name.toLowerCase() !== name.toLowerCase()) return { ok: false, reason: 'Name does not match the booking.' };
    b.cancelled = true;
    return { ok: true, reference, message: 'Abhishekam Darshan booking cancelled.' };
  },

  bookArchana({ names_nakshatras, slot_id, date, name }) {
    if (!Array.isArray(names_nakshatras) || names_nakshatras.length === 0)
      return { ok: false, reason: 'At least one name is required for archana.' };
    const slot = DARSHAN_SLOTS.find(s => s.id === slot_id);
    if (!slot) return { ok: false, reason: `Unknown slot id ${slot_id}. Valid: 1 to 5.` };
    const ref = genRef('ARC');
    S.archana.push({ ref, names_nakshatras, slot_id, date, name, cancelled: false });
    // Auto-add one combo kit per booking.
    const ex = S.offerings.find(o => o.offering_id === 'combo_kit');
    if (ex) ex.quantity += 1; else S.offerings.push({ offering_id: 'combo_kit', quantity: 1 });
    const fee = 30 * names_nakshatras.length;
    return { ok: true, reference: ref, names_count: names_nakshatras.length, archana_fee: `₹${fee}`, slot: `${slot.label} (${slot.start} – ${slot.end})`, date, combo_kit_added: true, combo_kit_note: 'One Archana combo kit (₹180) added to your offerings order.' };
  },

  cancelArchana({ reference, name }) {
    const b = S.archana.find(b => b.ref === reference && !b.cancelled);
    if (!b) return { ok: false, reason: `No active archana booking with reference ${reference}.` };
    if (b.name.toLowerCase() !== name.toLowerCase()) return { ok: false, reason: 'Name does not match the booking.' };
    b.cancelled = true;
    return { ok: true, reference, message: 'Archana booking cancelled. Combo kit fee (₹180) is non-refundable once prepared.' };
  },

  bookHomam({ date, participant_count, participant_names, purpose, name }) {
    if (!participant_count || participant_count < 1) return { ok: false, reason: 'participant_count must be at least 1.' };
    if (participant_count > MAX_HOMAM_PART) return { ok: false, reason: `Maximum ${MAX_HOMAM_PART} participants per Homam.` };
    if (homamTaken(date) >= MAX_HOMAM_PER_DAY) return { ok: false, reason: `No Homam slots available on ${date}. Maximum ${MAX_HOMAM_PER_DAY} per day.` };
    const ref = genRef('HOM');
    S.homam.push({ ref, date, participant_count, participant_names: participant_names || [], purpose: purpose || 'general', name, cancelled: false });
    return { ok: true, reference: ref, date, allocated_time: '6:00 am – 8:00 am', participant_count, fee: '₹2,500', purpose: purpose || 'general', next_step: 'Homam is at 6:00 am. Consider also booking a darshan slot for later that morning: Slot 2 (8:00 am–10:00 am) or Slot 3 (10:00 am–12:00 pm).' };
  },

  cancelHomam({ reference, name }) {
    const b = S.homam.find(b => b.ref === reference && !b.cancelled);
    if (!b) return { ok: false, reason: `No active Homam booking with reference ${reference}.` };
    if (b.name.toLowerCase() !== name.toLowerCase()) return { ok: false, reason: 'Name does not match the booking.' };
    b.cancelled = true;
    return { ok: true, reference, message: 'Homam booking cancelled.' };
  },

  orderOfferings(items) {
    if (items.length === 0) { S.offerings.length = 0; return { ok: true, message: 'Offerings order cleared.' }; }
    for (const item of items) {
      if (!OFFERINGS_CATALOG.find(o => o.id === item.offering_id))
        return { ok: false, reason: `Unknown offering: ${item.offering_id}. Valid: ${OFFERINGS_CATALOG.map(o => o.id).join(', ')}` };
      const ex = S.offerings.find(o => o.offering_id === item.offering_id);
      if (ex) ex.quantity = item.quantity; else S.offerings.push({ offering_id: item.offering_id, quantity: item.quantity });
    }
    S.offerings.splice(0, S.offerings.length, ...S.offerings.filter(o => o.quantity > 0));
    const total = S.offerings.reduce((n, o) => { const c = OFFERINGS_CATALOG.find(x => x.id === o.offering_id); return n + (c ? c.price * o.quantity : 0); }, 0);
    return { ok: true, offerings: S.offerings, total: `₹${total}` };
  },

  orderPrasadam(items) {
    if (items.length === 0) { S.prasadam.length = 0; return { ok: true, message: 'Prasadam order cleared.' }; }
    for (const item of items) {
      if (!PRASADAM_CATALOG.find(p => p.id === item.prasadam_id))
        return { ok: false, reason: `Unknown prasadam: ${item.prasadam_id}. Valid: ${PRASADAM_CATALOG.map(p => p.id).join(', ')}` };
      const ex = S.prasadam.find(p => p.prasadam_id === item.prasadam_id);
      if (ex) ex.quantity = item.quantity; else S.prasadam.push({ prasadam_id: item.prasadam_id, quantity: item.quantity });
    }
    S.prasadam.splice(0, S.prasadam.length, ...S.prasadam.filter(p => p.quantity > 0));
    const total = S.prasadam.reduce((n, p) => { const c = PRASADAM_CATALOG.find(x => x.id === p.prasadam_id); return n + (c ? c.price * p.quantity : 0); }, 0);
    return { ok: true, prasadam: S.prasadam, total: `₹${total}` };
  }
};
