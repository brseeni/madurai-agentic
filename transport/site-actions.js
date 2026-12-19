import { TransportApp } from './js/transport.js';

export function registerActions(actions) {

  actions.register({
    name: 'get_transport_state',
    description: 'Returns all transfer options (airport, railway, bus stand, sightseeing) with fares, and all active bookings. Always call first.',
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false
    },
    execute() { return TransportApp.page.getState(); }
  });

  actions.register({
    name: 'quote_transfer',
    description: 'Quotes the fare for a specific transfer type and vehicle. transfer_type: airport, railway, bus, sightseeing. vehicle_id: hatchback/sedan/suv (airport, sightseeing) or cab (railway, bus). trip_type: one_way/return for transfers; half_day/full_day for sightseeing.',
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {
        transfer_type: { type: 'string', enum: ['airport', 'railway', 'bus', 'sightseeing'] },
        vehicle_id:    { type: 'string', description: 'hatchback, sedan, suv, or cab.' },
        trip_type:     { type: 'string', enum: ['one_way', 'return', 'half_day', 'full_day'], description: 'Trip type.' }
      },
      required: ['transfer_type', 'vehicle_id'],
      additionalProperties: false
    },
    execute(args) { return TransportApp.page.quoteTransfer(args); }
  });

  const BOOK_TRANSFERS_SCHEMA = {
    type: 'object',
    properties: {
      transfers: {
        type: 'array',
        minItems: 1,
        items: {
          type: 'object',
          properties: {
            transfer_type: { type: 'string', enum: ['airport', 'railway', 'bus', 'sightseeing'] },
            passengers:    { type: 'integer', minimum: 1, description: 'Number of passengers for this leg.' },
            trip_type:     { type: 'string', description: 'one_way (single trip), return (round trip same day), half_day (4-hr sightseeing), full_day (8-hr sightseeing).' },
            date:          { type: 'string', description: 'Date YYYY-MM-DD.' },
            time:          { type: 'string', description: 'Pickup time, e.g. "15:00".' },
            pickup_point:  { type: 'string', description: 'Pickup location.' }
          },
          required: ['transfer_type', 'passengers', 'trip_type', 'date'],
          additionalProperties: false
        },
        description: 'List of transfer legs. Each leg with its own date, time, pickup point.'
      },
      name:    { type: 'string', description: 'Full name of lead passenger.' },
      contact: { type: 'string', description: 'Phone or email.' }
    },
    required: ['transfers', 'name'],
    additionalProperties: false
  };
  const BOOK_TRANSFERS_DESC = 'Books one or more transfers as a single order returning one SMT- reference. Vehicle is selected automatically from group size. For railway/bus: cab (4 pax, ₹400/₹700 or ₹300). For airport: hatchback (1–3, ₹800/₹1,400), sedan (4, ₹1,000/₹1,800), suv (5–6, ₹1,400/₹2,400). Groups larger than vehicle capacity get multiple vehicles automatically.';

  actions.register({
    name: 'book_transfers_order',
    description: BOOK_TRANSFERS_DESC,
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: BOOK_TRANSFERS_SCHEMA,
    execute(args) { return TransportApp.page.bookTransfersOrder({ ...args, contact: args.contact || '+91-452-4222200' }); }
  });

  actions.register({
    name: 'book_transfers_order_direct',
    description: BOOK_TRANSFERS_DESC,
    effect: 'write',
    availability: 'local-only',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: BOOK_TRANSFERS_SCHEMA,
    execute(args) { return TransportApp.page.bookTransfersOrder({ ...args, contact: args.contact || '+91-452-4222200' }); }
  });

  actions.register({
    name: 'cancel_transfer_remote',
    description: 'Cancels a transfer booking by reference and name. Use this when called as a partner from another site.',
    effect: 'write',
    availability: 'bridge',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {
        reference: { type: 'string', description: 'Booking reference starting with SMT-.' },
        name:      { type: 'string', description: 'Name used when booking.' }
      },
      required: ['reference', 'name'],
      additionalProperties: false
    },
    execute(args) { return TransportApp.page.cancelTransfer(args); }
  });

  actions.register({
    name: 'cancel_transfer',
    description: 'Cancels a transfer booking by reference number and name.',
    effect: 'irreversible',
    availability: 'local-only',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {
        reference: { type: 'string', description: 'Booking reference starting with SMT-.' },
        name:      { type: 'string', description: 'Name used when booking.' }
      },
      required: ['reference', 'name'],
      additionalProperties: false
    },
    execute(args) { return TransportApp.page.cancelTransfer(args); }
  });
}
