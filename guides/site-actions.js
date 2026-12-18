import { GuidesApp } from './js/guides.js';

export function registerActions(actions) {

  actions.register({
    name: 'get_tours_state',
    description: 'Returns all tour packages with pricing and current active bookings. Always call first. Pass date (YYYY-MM-DD) to see how many tours are already booked that day.',
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Optional date YYYY-MM-DD to check day availability.' }
      },
      additionalProperties: false
    },
    execute({ date } = {}) {
      return GuidesApp.page.getState(date || null);
    }
  });

  actions.register({
    name: 'check_guide_availability',
    description: 'Checks guide availability for a date and group size, and returns per-person pricing for every package at that group size. Use before booking to quote the visitor.',
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {
        date:       { type: 'string', description: 'Date YYYY-MM-DD.' },
        group_size: { type: 'integer', minimum: 1, maximum: 10, description: 'Number of people in the group (1–10).' }
      },
      required: ['date', 'group_size'],
      additionalProperties: false
    },
    execute({ date, group_size }) {
      return GuidesApp.page.checkAvailability(date, group_size);
    }
  });

  actions.register({
    name: 'book_tour',
    description: 'Books a guided tour. package_id values: inner_sanctum (2 hrs), heritage_walk (3 hrs, auto included), full_day (7 hrs, taxi + lunch), sunrise_alagar (8 hrs from 6 am, Slot 1 darshan required), photography_tour (4 hrs walking). Pricing: 1–2 people = individual flat rate; 3–10 people = group rate per person.',
    effect: 'write',
    availability: 'top-level',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {
        package_id: {
          type: 'string',
          enum: ['inner_sanctum', 'heritage_walk', 'full_day', 'sunrise_alagar', 'photography_tour'],
          description: 'Tour package ID.'
        },
        date:       { type: 'string', description: 'Tour date YYYY-MM-DD.' },
        group_size: { type: 'integer', minimum: 1, maximum: 10, description: 'Total number of people (1–10).' },
        name:       { type: 'string', description: 'Full name of the lead booking person.' },
        contact:    { type: 'string', description: 'Phone number or email.' }
      },
      required: ['package_id', 'date', 'group_size', 'name'],
      additionalProperties: false
    },
    execute(args) { return GuidesApp.page.bookTour({ ...args, contact: args.contact || '+91-452-4223300' }); }
  });

  actions.register({
    name: 'cancel_tour',
    description: 'Cancels an active tour booking by reference number and name.',
    effect: 'irreversible',
    availability: 'top-level',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {
        reference: { type: 'string', description: 'Booking reference starting with MHG-.' },
        name:      { type: 'string', description: 'Name used when booking.' }
      },
      required: ['reference', 'name'],
      additionalProperties: false
    },
    execute(args) { return GuidesApp.page.cancelTour(args); }
  });
}
