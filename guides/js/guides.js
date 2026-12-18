export const TOUR_PACKAGES = [
  {
    id: 'inner_sanctum',
    label: 'Temple Inner Sanctum Tour',
    duration: '2 hours',
    start_time: '2:00 pm',
    includes: 'Expert guide, inner gopuram entry, sculpture history',
    vehicle: null,
    price_individual: 500,
    price_group: 350,
    note: 'Fixed daily start: 2:00 pm. Individual flat rate (1–2 people). Group rate (3–10 people) is per person.'
  },
  {
    id: 'heritage_walk',
    label: 'Old Madurai Heritage Walk',
    duration: '3 hours',
    start_time: '4:00 pm',
    includes: 'Temple exterior, bazaar, textile district. Auto-rickshaw included.',
    vehicle: 'auto',
    price_individual: 700,
    price_group: 500,
    note: 'Fixed daily start: 4:00 pm. Individual flat rate (1–2 people). Group rate (3–10 people) is per person.'
  },
  {
    id: 'full_day',
    label: 'Full-day Madurai Experience',
    duration: '7 hours',
    start_time: '8:00 am',
    includes: 'Temple, old city, Nayak Palace, Teppakulam tank, lunch. Taxi included.',
    vehicle: 'taxi',
    price_individual: 1500,
    price_group: 1100,
    note: 'Fixed daily start: 8:00 am. Individual flat rate (1–2 people). Group rate (3–10 people) is per person.'
  },
  {
    id: 'sunrise_alagar',
    label: 'Sunrise Temple & Alagar Kovil',
    duration: '8 hours',
    start_time: '6:00 am',
    includes: '6:00 am darshan (Slot 1) + Alagar Kovil hill temple (20 km) + lunch. Taxi included.',
    vehicle: 'taxi',
    price_individual: 2000,
    price_group: 1500,
    note: 'Fixed daily start: 6:00 am — visitor must have Slot 1 darshan at Meenakshi Temple. Individual flat rate (1–2 people). Group rate (3–10 people) is per person.'
  },
  {
    id: 'photography_tour',
    label: 'Gopuram Photography Tour',
    duration: '4 hours',
    start_time: '4:00 pm',
    includes: 'Best angles, lighting windows, architecture. Walking tour — no vehicle.',
    vehicle: null,
    price_individual: 800,
    price_group: 600,
    note: 'Fixed daily start: 4:00 pm. Individual flat rate (1–2 people). Group rate (3–10 people) is per person.'
  }
];

const MAX_TOURS_PER_DAY = 10;

const genRef = prefix => prefix + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();

const S = {
  tours: []
};

const toursOnDate = date => S.tours.filter(b => b.date === date && !b.cancelled);

export class GuidesApp {
  static get page() { return GuidesPage; }
}

const GuidesPage = {
  getState(date) {
    return {
      packages: TOUR_PACKAGES,
      active_bookings: S.tours.filter(b => !b.cancelled),
      tours_booked_on_date: date ? toursOnDate(date).length : null,
      today: new Date().toISOString().slice(0, 10),
      note: 'Demo portal: bookings are simulated in page memory only. Cleared on refresh.'
    };
  },

  checkAvailability(date, group_size) {
    const booked = toursOnDate(date).length;
    const available = booked < MAX_TOURS_PER_DAY;
    const isGroup = group_size >= 3;
    return {
      date,
      group_size,
      available,
      tours_booked_this_day: booked,
      pricing_tier: isGroup ? 'group' : 'individual',
      packages: TOUR_PACKAGES.map(p => ({
        id: p.id,
        label: p.label,
        duration: p.duration,
        price_per_person: isGroup ? p.price_group : p.price_individual,
        total_fee: (isGroup ? p.price_group : p.price_individual) * group_size
      }))
    };
  },

  bookTour({ package_id, date, group_size, name, contact }) {
    const pkg = TOUR_PACKAGES.find(p => p.id === package_id);
    if (!pkg) return { ok: false, reason: `Unknown package: ${package_id}. Valid: ${TOUR_PACKAGES.map(p => p.id).join(', ')}.` };
    if (!group_size || group_size < 1) return { ok: false, reason: 'group_size must be at least 1.' };
    if (group_size > 10) return { ok: false, reason: 'Maximum group size is 10.' };
    if (toursOnDate(date).length >= MAX_TOURS_PER_DAY) return { ok: false, reason: `No guide slots available on ${date}. Try a different date.` };
    const isGroup = group_size >= 3;
    const price_pp = isGroup ? pkg.price_group : pkg.price_individual;
    const total = price_pp * group_size;
    const ref = genRef('MHG');
    S.tours.push({ ref, package_id, date, group_size, name, contact: contact || '', total_fee: total, cancelled: false });
    return {
      ok: true,
      reference: ref,
      package: pkg.label,
      start_time: pkg.start_time,
      duration: pkg.duration,
      includes: pkg.includes,
      date,
      group_size,
      pricing_tier: isGroup ? 'group' : 'individual',
      price_per_person: `₹${price_pp}`,
      total_fee: `₹${total}`,
      name
    };
  },

  cancelTour({ reference, name }) {
    const b = S.tours.find(b => b.ref === reference && !b.cancelled);
    if (!b) return { ok: false, reason: `No active tour booking with reference ${reference}.` };
    if (b.name.toLowerCase() !== name.toLowerCase()) return { ok: false, reason: 'Name does not match the booking.' };
    b.cancelled = true;
    return { ok: true, reference, message: 'Tour booking cancelled.' };
  },

  checkCancelTour(reference, name) {
    const b = S.tours.find(b => b.ref === reference && !b.cancelled);
    if (!b) return { ok: false, reason: `No active tour booking with reference ${reference}.` };
    if (b.name.toLowerCase() !== name.toLowerCase()) return { ok: false, reason: 'Name does not match.' };
    const pkg = TOUR_PACKAGES.find(p => p.id === b.package_id);
    return { ok: true, booking: { reference, package: pkg?.label, date: b.date, group_size: b.group_size, total_fee: `₹${b.total_fee}`, name: b.name } };
  }
};
