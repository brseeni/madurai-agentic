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
  darshan:     [],   // {ref,darshan_type,slot_id,date,visitors,name,contact,cancelled}
  abhishekam:  [],   // {ref,date,pilgrims,name,contact,cancelled}
  archana:     [],   // {ref,date,slot_id,names_nakshatras,name,cancelled}
  homam:       [],   // {ref,date,participant_count,participant_names,purpose,name,cancelled}
  offerings:   [],   // {offering_id,quantity}  — pending cart
  prasadam:    [],   // {prasadam_id,quantity}   — pending cart
  pilgrimages: []    // {ref,name,contact,date,lineItems,total,cancelled}
};

const CART = { darshan: null, abhishekam: null, archana: null, homam: null };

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
      cart: {
        darshan:    CART.darshan,
        abhishekam: CART.abhishekam,
        archana:    CART.archana,
        homam:      CART.homam,
        offerings:  S.offerings,
        prasadam:   S.prasadam
      },
      confirmed_pilgrimages: S.pilgrimages.filter(p => !p.cancelled),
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
    const ref   = genRef('DAR');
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

  bookArchana({ names_nakshatras, date, name }) {
    if (!Array.isArray(names_nakshatras) || names_nakshatras.length === 0)
      return { ok: false, reason: 'At least one name is required for archana.' };
    const hasDarshan = S.darshan.some(b => b.date === date && !b.cancelled);
    if (!hasDarshan) return { ok: false, reason: `Archana requires an active darshan booking for ${date}. Please book darshan first, then archana.` };
    const ref = genRef('ARC');
    S.archana.push({ ref, names_nakshatras, date, name, cancelled: false });
    // Auto-add one combo kit per booking.
    const ex = S.offerings.find(o => o.offering_id === 'combo_kit');
    if (ex) ex.quantity += 1; else S.offerings.push({ offering_id: 'combo_kit', quantity: 1 });
    const fee = 30 * names_nakshatras.length;
    return { ok: true, reference: ref, names_count: names_nakshatras.length, archana_fee: `₹${fee}`, date, combo_kit_added: true, combo_kit_note: 'One Archana combo kit (₹180) added to your offerings order.' };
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
    if (items.length > 0 && items.some(i => i.quantity > 0)) {
      const hasCeremony = S.darshan.some(b => !b.cancelled)
        || S.abhishekam.some(b => !b.cancelled)
        || S.homam.some(b => !b.cancelled)
        || CART.darshan !== null
        || CART.abhishekam !== null
        || CART.homam !== null;
      if (!hasCeremony) {
        return { ok: false, reason: 'Pre-darshan offerings require an active darshan, Abhishekam Darshan or Homam booking. Please book a darshan slot first, then add offerings.' };
      }
    }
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
  },

  getCart() {
    let total = 0;
    if (CART.darshan) total += (DARSHAN_TYPES[CART.darshan.darshan_type]?.fee || 0) * CART.darshan.visitors;
    if (CART.abhishekam) total += 500 * CART.abhishekam.pilgrims;
    if (CART.archana)    total += 30 * CART.archana.names_nakshatras.length;
    if (CART.homam)      total += 2500;
    total += S.offerings.reduce((n, o) => { const c = OFFERINGS_CATALOG.find(x => x.id === o.offering_id); return n + (c ? c.price * o.quantity : 0); }, 0);
    total += S.prasadam.reduce((n, p)  => { const c = PRASADAM_CATALOG.find(x => x.id === p.prasadam_id);  return n + (c ? c.price * p.quantity : 0); }, 0);
    const count = (CART.darshan ? 1 : 0) + (CART.abhishekam ? 1 : 0) + (CART.archana ? 1 : 0) + (CART.homam ? 1 : 0)
                + S.offerings.reduce((n, o) => n + o.quantity, 0) + S.prasadam.reduce((n, p) => n + p.quantity, 0);
    return { darshan: CART.darshan, abhishekam: CART.abhishekam, archana: CART.archana, homam: CART.homam, offerings: S.offerings, prasadam: S.prasadam, item_count: count, total };
  },

  addDarshanToCart({ darshan_type, slot_id, date, visitors, name, contact }) {
    if (!DARSHAN_TYPES[darshan_type]) return { ok: false, reason: 'Unknown darshan type. Use: free, special, vip.' };
    const slot = DARSHAN_SLOTS.find(s => s.id === slot_id);
    if (!slot) return { ok: false, reason: `Unknown slot id ${slot_id}.` };
    if (!visitors || visitors < 1) return { ok: false, reason: 'visitors must be at least 1.' };
    const avail = SLOT_CAPACITY - slotTaken(date, slot_id);
    if (visitors > avail) return { ok: false, reason: `Only ${avail} spots left in ${slot.label} on ${date}.` };
    CART.darshan = { darshan_type, slot_id, date, visitors, name, contact: contact || '' };
    const fee = DARSHAN_TYPES[darshan_type].fee * visitors;
    return { ok: true, message: `${DARSHAN_TYPES[darshan_type].label} Slot ${slot_id} added to cart.`, fee: fee > 0 ? `₹${fee}` : 'Free' };
  },

  addAbhishekamToCart({ date, pilgrims, name, contact }) {
    if (!pilgrims || pilgrims < 1) return { ok: false, reason: 'pilgrims must be at least 1.' };
    const avail = ABHISHEKAM_CAPACITY - abhTaken(date);
    if (pilgrims > avail) return { ok: false, reason: `Only ${avail} spots left on ${date}.` };
    CART.abhishekam = { date, pilgrims, name, contact: contact || '' };
    return { ok: true, message: 'Abhishekam Darshan added to cart.', fee: `₹${500 * pilgrims}` };
  },

  addArchanaToCart({ names_nakshatras, date, name }) {
    if (!Array.isArray(names_nakshatras) || names_nakshatras.length === 0) return { ok: false, reason: 'At least one name required.' };
    CART.archana = { names_nakshatras, date, name };
    const ex = S.offerings.find(o => o.offering_id === 'combo_kit');
    if (ex) ex.quantity = Math.max(ex.quantity, 1); else S.offerings.push({ offering_id: 'combo_kit', quantity: 1 });
    return { ok: true, message: 'Archana added to cart. Combo kit (₹180) added to offerings — you can remove it if not needed.', fee: `₹${30 * names_nakshatras.length}` };
  },

  addHomamToCart({ date, participant_count, participant_names, purpose, name }) {
    if (!participant_count || participant_count < 1) return { ok: false, reason: 'participant_count must be at least 1.' };
    if (participant_count > MAX_HOMAM_PART) return { ok: false, reason: `Maximum ${MAX_HOMAM_PART} participants.` };
    if (homamTaken(date) >= MAX_HOMAM_PER_DAY) return { ok: false, reason: `No Homam slots available on ${date}.` };
    CART.homam = { date, participant_count, participant_names: participant_names || [], purpose: purpose || 'general', name };
    return { ok: true, message: 'Homam added to cart.', fee: '₹2,500' };
  },

  removeFromCart(type) {
    if (!['darshan', 'abhishekam', 'archana', 'homam'].includes(type)) return { ok: false, reason: `Unknown cart item type: ${type}` };
    CART[type] = null;
    return { ok: true, message: `${type} removed from cart.` };
  },

  resetCart() {
    CART.darshan = CART.abhishekam = CART.archana = CART.homam = null;
    S.offerings.splice(0, S.offerings.length);
    S.prasadam.splice(0, S.prasadam.length);
    return { ok: true };
  },

  confirmCart({ name, contact }) {
    if (!name?.trim()) return { ok: false, reason: 'Please provide the lead pilgrim name.' };
    const cart = this.getCart();
    if (cart.item_count === 0) return { ok: false, reason: 'Cart is empty.' };
    const hasOfferings = S.offerings.some(o => o.quantity > 0);
    const hasCeremony = CART.darshan || CART.abhishekam || CART.homam;
    if (hasOfferings && !hasCeremony) {
      return { ok: false, reason: 'Pre-darshan offerings in your cart require a darshan, Abhishekam Darshan or Homam booking. Please add one to your cart first.' };
    }
    const ref = genRef('PIL');
    const lineItems = [];
    let total = 0;
    const visitDate = CART.darshan?.date || CART.abhishekam?.date || CART.archana?.date || CART.homam?.date || new Date().toISOString().slice(0, 10);

    if (CART.darshan) {
      const type = DARSHAN_TYPES[CART.darshan.darshan_type]; const slot = DARSHAN_SLOTS.find(s => s.id === CART.darshan.slot_id);
      const fee = type.fee * CART.darshan.visitors;
      lineItems.push({ category: 'Darshan', label: `${type.label}`, detail: `${slot.label} (${slot.start}–${slot.end}), ${CART.darshan.visitors} visitor${CART.darshan.visitors > 1 ? 's' : ''}`, date: CART.darshan.date, fee });
      total += fee;
      S.darshan.push({ ref: ref + '-D', ...CART.darshan, cancelled: false });
      CART.darshan = null;
    }
    if (CART.abhishekam) {
      const fee = 500 * CART.abhishekam.pilgrims;
      lineItems.push({ category: 'Abhishekam Darshan', label: 'Abhishekam Darshan', detail: `${CART.abhishekam.pilgrims} pilgrim${CART.abhishekam.pilgrims > 1 ? 's' : ''}, 5:00am–6:00am. Full prasadam kit included.`, date: CART.abhishekam.date, fee });
      total += fee;
      S.abhishekam.push({ ref: ref + '-A', ...CART.abhishekam, cancelled: false });
      CART.abhishekam = null;
    }
    if (CART.archana) {
      const fee = 30 * CART.archana.names_nakshatras.length;
      lineItems.push({ category: 'Archana', label: 'Archana', detail: `Names: ${CART.archana.names_nakshatras.map(n => n.name).join(', ')}`, date: CART.archana.date, fee });
      total += fee;
      S.archana.push({ ref: ref + '-C', ...CART.archana, cancelled: false });
      CART.archana = null;
    }
    if (CART.homam) {
      lineItems.push({ category: 'Homam', label: 'Homam (Sacred Fire Ritual)', detail: `${CART.homam.participant_count} participant${CART.homam.participant_count > 1 ? 's' : ''}, 6:00am–8:00am, purpose: ${CART.homam.purpose}`, date: CART.homam.date, fee: 2500 });
      total += 2500;
      S.homam.push({ ref: ref + '-H', ...CART.homam, cancelled: false });
      CART.homam = null;
    }
    for (const o of S.offerings.filter(x => x.quantity > 0)) {
      const c = OFFERINGS_CATALOG.find(x => x.id === o.offering_id);
      if (c) { lineItems.push({ category: 'Offering', label: c.label, detail: `×${o.quantity}`, fee: c.price * o.quantity }); total += c.price * o.quantity; }
    }
    for (const p of S.prasadam.filter(x => x.quantity > 0)) {
      const c = PRASADAM_CATALOG.find(x => x.id === p.prasadam_id);
      if (c) { lineItems.push({ category: 'Prasadam', label: c.label, detail: `×${p.quantity}`, fee: c.price * p.quantity }); total += c.price * p.quantity; }
    }
    S.pilgrimages.push({ ref, name: name.trim(), contact: contact || '', date: visitDate, lineItems, total, cancelled: false });
    S.offerings.splice(0, S.offerings.length);
    S.prasadam.splice(0, S.prasadam.length);
    return { ok: true, reference: ref, name: name.trim(), date: visitDate, line_items: lineItems.map(i => `${i.category}: ${i.label} ${i.detail} — ${i.fee > 0 ? '₹' + i.fee : 'Free'}`), total: `₹${total}` };
  },

  cancelPilgrimage({ reference, name }) {
    const p = S.pilgrimages.find(p => p.ref === reference && !p.cancelled);
    if (!p) return { ok: false, reason: `No active pilgrimage booking with reference ${reference}.` };
    if (p.name.toLowerCase() !== name.toLowerCase()) return { ok: false, reason: 'Name does not match the booking.' };
    p.cancelled = true;
    return { ok: true, reference, message: 'Pilgrimage booking cancelled.' };
  }
};
