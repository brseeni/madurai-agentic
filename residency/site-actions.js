import { ResidencyApp } from './js/residency.js';

export function registerActions(actions) {

  actions.register({
    name: 'get_residency_state',
    description: 'Returns room types with rates, meal options, check-in/out policies, and all active bookings. Always call first.',
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false
    },
    execute() { return ResidencyApp.page.getState(); }
  });

  actions.register({
    name: 'search_rooms',
    description: 'Searches room availability for given dates and guest count. Returns available rooms with per-night rates and total costs.',
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {
        checkin:  { type: 'string', description: 'Check-in date YYYY-MM-DD.' },
        checkout: { type: 'string', description: 'Check-out date YYYY-MM-DD.' },
        guests:   { type: 'integer', minimum: 1, maximum: 10, description: 'Number of guests.' }
      },
      required: ['checkin', 'checkout', 'guests'],
      additionalProperties: false
    },
    execute({ checkin, checkout, guests }) {
      return ResidencyApp.page.searchAvailability(checkin, checkout, guests);
    }
  });

  actions.register({
    name: 'quote_stay',
    description: 'Quotes the total room cost for a stay including optional early/late check-in-out add-ons. Use before booking to show the visitor a full breakdown.',
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {
        room_id:  { type: 'string', enum: ['standard_suite', 'family_suite', 'deluxe_suite'], description: 'Room type.' },
        checkin:  { type: 'string', description: 'Check-in date YYYY-MM-DD.' },
        checkout: { type: 'string', description: 'Check-out date YYYY-MM-DD.' },
        guests:   { type: 'integer', minimum: 1 },
        early_checkin_hours: { type: 'number', description: 'Hours before 11:00 am to arrive (0–1). Over 1 hour = full extra night charged.' },
        late_checkout_hours: { type: 'number', description: 'Hours after 10:00 am to leave (0–1). Over 1 hour = full extra night charged.' }
      },
      required: ['room_id', 'checkin', 'checkout', 'guests'],
      additionalProperties: false
    },
    execute(args) { return ResidencyApp.page.quoteStay(args); }
  });

  const BOOK_ROOMS_SCHEMA = {
    type: 'object',
    properties: {
      rooms: {
        type: 'array',
        minItems: 1,
        items: {
          type: 'object',
          properties: {
            room_id: { type: 'string', enum: ['standard_suite', 'family_suite', 'deluxe_suite'] },
            guests:  { type: 'integer', minimum: 1, maximum: 10 }
          },
          required: ['room_id', 'guests'],
          additionalProperties: false
        },
        description: 'List of rooms to book. For 10 guests needing family suites (max 4 each), pass 3 family_suite entries.'
      },
      checkin:  { type: 'string', description: 'Check-in date YYYY-MM-DD.' },
      checkout: { type: 'string', description: 'Check-out date YYYY-MM-DD.' },
      name:     { type: 'string', description: 'Full name of lead guest.' },
      contact:  { type: 'string', description: 'Phone or email.' }
    },
    required: ['rooms', 'checkin', 'checkout', 'name'],
    additionalProperties: false
  };
  const BOOK_ROOMS_DESC = 'Books one or more rooms as a single order returning one SMR- reference. room_id values: standard_suite (₹1,200/night, max 2 guests), family_suite (₹2,400/night, max 4 guests), deluxe_suite (₹3,200/night, gopuram view, max 2 guests). All rooms share the same check-in/check-out. Check-in 11:00 am · Check-out 10:00 am · 5-min walk from east gopuram · Vegetarian meals only.';

  actions.register({
    name: 'book_rooms_order',
    description: BOOK_ROOMS_DESC,
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: BOOK_ROOMS_SCHEMA,
    execute(args) { return ResidencyApp.page.bookRoomsOrder({ ...args, contact: args.contact || '+91-452-4221100' }); }
  });

  actions.register({
    name: 'book_rooms_order_direct',
    description: BOOK_ROOMS_DESC,
    effect: 'write',
    availability: 'local-only',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: BOOK_ROOMS_SCHEMA,
    execute(args) { return ResidencyApp.page.bookRoomsOrder({ ...args, contact: args.contact || '+91-452-4221100' }); }
  });

  actions.register({
    name: 'cancel_booking',
    description: 'Cancels a room booking by reference and name.',
    effect: 'irreversible',
    availability: 'local-only',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {
        reference: { type: 'string', description: 'Booking reference starting with SMR-.' },
        name:      { type: 'string', description: 'Name used when booking.' }
      },
      required: ['reference', 'name'],
      additionalProperties: false
    },
    execute(args) { return ResidencyApp.page.cancelBooking(args); }
  });
}
