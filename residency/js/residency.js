export const ROOM_CATALOG = [
  {
    id: 'standard_suite',
    label: 'Standard Suite',
    beds: '1 king bed',
    features: 'Air-conditioned',
    rate: 1200,
    max_guests: 2
  },
  {
    id: 'family_suite',
    label: 'Family Suite',
    beds: '2 queen beds',
    features: 'AC, sitting area',
    rate: 2400,
    max_guests: 4
  },
  {
    id: 'deluxe_suite',
    label: 'Deluxe Suite',
    beds: '1 king bed',
    features: 'AC, sitting area, private balcony, gopuram view',
    rate: 3200,
    max_guests: 2
  }
];

export const MEAL_CATALOG = [
  { id: 'breakfast', label: 'South Indian breakfast', price: 200 },
  { id: 'lunch',     label: 'Traditional thali lunch', price: 320 },
  { id: 'dinner',    label: 'South Indian dinner',     price: 200 }
];

const CHECKIN_TIME  = '11:00 am';
const CHECKOUT_TIME = '10:00 am';
const EARLY_LATE_RATE = 300;

const genRef = () => 'SMR-' + Math.random().toString(36).slice(2, 7).toUpperCase();

const S = { bookings: [] };

const nights = (checkin, checkout) => {
  const ms = new Date(checkout) - new Date(checkin);
  return Math.round(ms / (1000 * 60 * 60 * 24));
};

const hasConflict = (roomId, checkin, checkout) =>
  S.bookings.some(b =>
    !b.cancelled && b.room_id === roomId &&
    new Date(b.checkout) > new Date(checkin) &&
    new Date(b.checkin)  < new Date(checkout)
  );

function calcMealCost(meals, n) {
  if (!meals || !meals.length) return { items: [], total: 0 };
  const items = [];
  let total = 0;
  for (const m of meals) {
    const meal = MEAL_CATALOG.find(x => x.id === m.meal_id);
    if (!meal || !m.persons || m.persons < 1) continue;
    const cost = meal.price * m.persons * n;
    items.push({ label: `${meal.label} × ${m.persons}p × ${n} day${n > 1 ? 's' : ''}`, amount: cost });
    total += cost;
  }
  return { items, total };
}

function calcAddOns(room, early, late) {
  const items = [];
  let total = 0;
  if (early > 0) {
    const cost = early >= 1 ? room.rate : EARLY_LATE_RATE * early;
    items.push({ label: `Early check-in (${early}h before ${CHECKIN_TIME})`, amount: Math.round(cost) });
    total += Math.round(cost);
  }
  if (late > 0) {
    const cost = late >= 1 ? room.rate : EARLY_LATE_RATE * late;
    items.push({ label: `Late check-out (${late}h after ${CHECKOUT_TIME})`, amount: Math.round(cost) });
    total += Math.round(cost);
  }
  return { items, total };
}

export class ResidencyApp {
  static get page() { return ResidencyPage; }
}

const ResidencyPage = {
  getState() {
    return {
      rooms: ROOM_CATALOG,
      meals: MEAL_CATALOG,
      active_bookings: S.bookings.filter(b => !b.cancelled),
      checkin_time:  CHECKIN_TIME,
      checkout_time: CHECKOUT_TIME,
      early_late_policy: `Early check-in or late check-out within 1 hour of standard time: ₹${EARLY_LATE_RATE}/hour. More than 1 hour: full extra night charged.`,
      today: new Date().toISOString().slice(0, 10),
      note: 'Demo portal: bookings are simulated in page memory only. Cleared on refresh.'
    };
  },

  searchAvailability(checkin, checkout, guests) {
    const n = nights(checkin, checkout);
    if (n <= 0) return { ok: false, reason: 'Check-out must be at least one day after check-in.' };
    return {
      ok: true,
      checkin,
      checkout,
      nights: n,
      guests,
      rooms: ROOM_CATALOG.map(room => {
        const conflict = hasConflict(room.id, checkin, checkout);
        const tooSmall = guests > room.max_guests;
        return {
          id:              room.id,
          label:           room.label,
          beds:            room.beds,
          features:        room.features,
          rate_per_night:  room.rate,
          total_room_cost: room.rate * n,
          max_guests:      room.max_guests,
          available:       !conflict && !tooSmall,
          unavailable_reason: conflict
            ? 'Already booked for these dates'
            : tooSmall ? `Accommodates max ${room.max_guests} guests` : null
        };
      })
    };
  },

  quoteStay({ room_id, checkin, checkout, guests, meals_per_day, early_checkin_hours, late_checkout_hours }) {
    const room = ROOM_CATALOG.find(r => r.id === room_id);
    if (!room) return { ok: false, reason: `Unknown room type: ${room_id}` };
    const n = nights(checkin, checkout);
    if (n <= 0) return { ok: false, reason: 'Check-out must be after check-in.' };

    const roomCost = room.rate * n;
    const lineItems = [{ label: `${room.label} × ${n} night${n > 1 ? 's' : ''}`, amount: roomCost }];
    let total = roomCost;

    const meals = calcMealCost(meals_per_day, n);
    lineItems.push(...meals.items);
    total += meals.total;

    const addOns = calcAddOns(room, early_checkin_hours || 0, late_checkout_hours || 0);
    lineItems.push(...addOns.items);
    total += addOns.total;

    return { ok: true, room: room.label, checkin, checkout, nights: n, guests, line_items: lineItems, total: `₹${total}` };
  },

  bookRoom({ room_id, checkin, checkout, guests, name, contact, meals_per_day, early_checkin_hours, late_checkout_hours }) {
    const room = ROOM_CATALOG.find(r => r.id === room_id);
    if (!room) return { ok: false, reason: `Unknown room type: ${room_id}` };
    const n = nights(checkin, checkout);
    if (n <= 0) return { ok: false, reason: 'Check-out must be after check-in.' };
    if (guests > room.max_guests) return { ok: false, reason: `${room.label} accommodates max ${room.max_guests} guests.` };
    if (hasConflict(room_id, checkin, checkout)) return { ok: false, reason: `${room.label} is already booked for those dates. Try a different room type or dates.` };

    const roomCost = room.rate * n;
    const lineItems = [{ label: `${room.label} × ${n} night${n > 1 ? 's' : ''}`, amount: roomCost }];
    let total = roomCost;

    const meals = calcMealCost(meals_per_day, n);
    lineItems.push(...meals.items);
    total += meals.total;

    const addOns = calcAddOns(room, early_checkin_hours || 0, late_checkout_hours || 0);
    lineItems.push(...addOns.items);
    total += addOns.total;

    const ref = genRef();
    S.bookings.push({
      ref, room_id, checkin, checkout, guests, name, contact: contact || '',
      total, lineItems, meals_per_day: meals_per_day || [], cancelled: false
    });
    return {
      ok:            true,
      reference:     ref,
      room:          room.label,
      beds:          room.beds,
      features:      room.features,
      checkin,
      checkout,
      nights:        n,
      guests,
      name,
      checkin_time:  CHECKIN_TIME,
      checkout_time: CHECKOUT_TIME,
      line_items:    lineItems,
      total:         `₹${total}`
    };
  },

  cancelBooking({ reference, name }) {
    const b = S.bookings.find(b => b.ref === reference && !b.cancelled);
    if (!b) return { ok: false, reason: `No active booking with reference ${reference}.` };
    if (b.name.toLowerCase() !== name.toLowerCase()) return { ok: false, reason: 'Name does not match the booking.' };
    b.cancelled = true;
    return { ok: true, reference, message: 'Booking cancelled successfully.' };
  },

  checkCancelBooking(reference, name) {
    const b = S.bookings.find(b => b.ref === reference && !b.cancelled);
    if (!b) return { ok: false, reason: `No active booking with reference ${reference}.` };
    if (b.name.toLowerCase() !== name.toLowerCase()) return { ok: false, reason: 'Name does not match.' };
    const room = ROOM_CATALOG.find(r => r.id === b.room_id);
    return {
      ok: true,
      booking: {
        reference: b.ref,
        room:      room?.label || b.room_id,
        checkin:   b.checkin,
        checkout:  b.checkout,
        guests:    b.guests,
        total:     `₹${b.total}`,
        name:      b.name
      }
    };
  }
};
