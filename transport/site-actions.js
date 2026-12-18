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
    description: 'Quotes the fare for a specific transfer type and vehicle. transfer_type: airport, railway, bus, sightseeing. vehicle_id: hatchback/sedan/suv (airport, sightseeing) or auto/cab (railway, bus). trip_type: one_way/return for transfers; half_day/full_day for sightseeing.',
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {
        transfer_type: { type: 'string', enum: ['airport', 'railway', 'bus', 'sightseeing'] },
        vehicle_id:    { type: 'string', description: 'hatchback, sedan, suv, auto, or cab.' },
        trip_type:     { type: 'string', enum: ['one_way', 'return', 'half_day', 'full_day'], description: 'Trip type.' }
      },
      required: ['transfer_type', 'vehicle_id'],
      additionalProperties: false
    },
    execute(args) { return TransportApp.page.quoteTransfer(args); }
  });

  actions.register({
    name: 'book_transfer',
    description: 'Books a transfer or sightseeing vehicle. Airport: hatchback ₹800/₹1,400, sedan ₹1,000/₹1,800, suv ₹1,400/₹2,400 (one-way/return). Railway: auto ₹200/₹360, cab ₹400/₹700. Bus stand: auto ₹160, cab ₹300 (one-way only). Sightseeing: hatchback ₹1,600/₹3,000, sedan ₹2,000/₹3,600, suv ₹2,800/₹5,000 (half/full day).',
    effect: 'write',
    availability: 'top-level',
    callerOrigins: ['https://brseeni.github.io'],
    inputSchema: {
      type: 'object',
      properties: {
        transfer_type: { type: 'string', enum: ['airport', 'railway', 'bus', 'sightseeing'] },
        vehicle_id:    { type: 'string', description: 'hatchback, sedan, suv, auto, or cab.' },
        trip_type:     { type: 'string', enum: ['one_way', 'return', 'half_day', 'full_day'] },
        date:          { type: 'string', description: 'Date YYYY-MM-DD.' },
        time:          { type: 'string', description: 'Pickup time, e.g. "15:00" or "3:00 pm".' },
        pickup_point:  { type: 'string', description: 'Pickup location or address.' },
        name:          { type: 'string', description: 'Full name of the lead passenger.' },
        contact:       { type: 'string', description: 'Phone or email.' }
      },
      required: ['transfer_type', 'vehicle_id', 'trip_type', 'date', 'name'],
      additionalProperties: false
    },
    execute(args) { return TransportApp.page.bookTransfer({ ...args, contact: args.contact || '+91-452-4222200' }); }
  });

  actions.register({
    name: 'cancel_transfer',
    description: 'Cancels a transfer booking by reference number and name.',
    effect: 'irreversible',
    availability: 'top-level',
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
