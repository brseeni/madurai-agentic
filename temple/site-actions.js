import { TempleApp } from './js/temple.js';

export function registerActions(actions) {

  actions.register({
    name: 'get_temple_state',
    description: 'Returns current darshan slot schedule with availability for a date, puja catalog, offerings and prasadam catalog. Always call first. Pass date (YYYY-MM-DD) to get slot availability.',
    effect: 'read',
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Visit date in YYYY-MM-DD format. Required to see slot availability.' }
      },
      additionalProperties: false
    },
    execute({ date } = {}) {
      return TempleApp.page.getState(date || null);
    }
  });

  actions.register({
    name: 'book_darshan',
    description: 'Books a darshan slot. darshan_type: free (no fee, no ID), special (₹100/person, ID required), vip (₹250/person, ID required). Children under 12 are free when accompanied — do not count them in visitors. slot_id: 1=6am-8am, 2=8am-10am, 3=10am-12pm, 4=4pm-6pm, 5=6pm-8pm.',
    effect: 'irreversible',
    inputSchema: {
      type: 'object',
      properties: {
        darshan_type: { type: 'string', enum: ['free', 'special', 'vip'], description: 'Type of darshan.' },
        slot_id:      { type: 'integer', minimum: 1, maximum: 5, description: 'Slot number 1–5.' },
        date:         { type: 'string', description: 'Visit date YYYY-MM-DD.' },
        visitors:     { type: 'integer', minimum: 1, maximum: 50, description: 'Number of adult visitors. Do not count children under 12.' },
        name:         { type: 'string', description: 'Full name of the lead visitor.' },
        contact:      { type: 'string', description: 'Phone number or email.' }
      },
      required: ['darshan_type', 'slot_id', 'date', 'visitors', 'name'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.bookDarshan(args); }
  });

  actions.register({
    name: 'cancel_darshan',
    description: 'Cancels an active darshan booking by reference number and name.',
    effect: 'irreversible',
    inputSchema: {
      type: 'object',
      properties: {
        reference: { type: 'string', description: 'Booking reference starting with DAR-.' },
        name:      { type: 'string', description: 'Name used when booking.' }
      },
      required: ['reference', 'name'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.cancelDarshan(args); }
  });

  actions.register({
    name: 'book_abhishekam_darshan',
    description: 'Books the special Abhishekam Darshan at 5:00 am–6:00 am (before temple opens). Limited to 20 pilgrims per day. Fee: ₹500/person. Full prasadam kit free for every participant. ID proof required.',
    effect: 'irreversible',
    inputSchema: {
      type: 'object',
      properties: {
        date:     { type: 'string', description: 'Date YYYY-MM-DD.' },
        pilgrims: { type: 'integer', minimum: 1, maximum: 20, description: 'Number of pilgrims.' },
        name:     { type: 'string', description: 'Full name of the lead pilgrim.' },
        contact:  { type: 'string', description: 'Phone number or email.' }
      },
      required: ['date', 'pilgrims', 'name'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.bookAbhishekamDarshan(args); }
  });

  actions.register({
    name: 'cancel_abhishekam_darshan',
    description: 'Cancels an active Abhishekam Darshan booking by reference and name.',
    effect: 'irreversible',
    inputSchema: {
      type: 'object',
      properties: {
        reference: { type: 'string', description: 'Booking reference starting with ABH-.' },
        name:      { type: 'string', description: 'Name used when booking.' }
      },
      required: ['reference', 'name'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.cancelAbhishekamDarshan(args); }
  });

  actions.register({
    name: 'book_archana',
    description: 'Books archana. Priest chants each name and nakshatra before the deity. Fee: ₹30 per name. One archana combo kit (₹180) is added per booking regardless of how many names.',
    effect: 'irreversible',
    inputSchema: {
      type: 'object',
      properties: {
        names_nakshatras: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            properties: {
              name:      { type: 'string', description: 'Full name.' },
              nakshatra: { type: 'string', description: 'Birth star (nakshatra). Optional if unknown.' }
            },
            required: ['name'],
            additionalProperties: false
          },
          description: 'List of names (and nakshatras where known) for archana.'
        },
        date: { type: 'string', description: 'Date YYYY-MM-DD.' },
        name: { type: 'string', description: 'Full name of the lead pilgrim making the booking.' }
      },
      required: ['names_nakshatras', 'date', 'name'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.bookArchana(args); }
  });

  actions.register({
    name: 'cancel_archana',
    description: 'Cancels an active archana booking. Note: combo kit fee (₹180) is non-refundable once prepared.',
    effect: 'irreversible',
    inputSchema: {
      type: 'object',
      properties: {
        reference: { type: 'string', description: 'Booking reference starting with ARC-.' },
        name:      { type: 'string', description: 'Name used when booking.' }
      },
      required: ['reference', 'name'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.cancelArchana(args); }
  });

  actions.register({
    name: 'book_homam',
    description: 'Books a Homam (sacred fire ritual). Fee: ₹2,500. Allocated at 6:00 am–8:00 am. Max 2 ceremonies per day, max 6 participants each. After confirming, remind the visitor to also book a darshan slot later in the day.',
    effect: 'irreversible',
    inputSchema: {
      type: 'object',
      properties: {
        date:              { type: 'string', description: 'Date YYYY-MM-DD.' },
        participant_count: { type: 'integer', minimum: 1, maximum: 6, description: 'Number of participants (max 6).' },
        participant_names: { type: 'array', items: { type: 'string' }, description: 'Names of participants. Optional.' },
        purpose:           { type: 'string', description: 'Purpose of the Homam (e.g., prosperity, health, wedding, general).' },
        name:              { type: 'string', description: 'Name of the lead pilgrim.' }
      },
      required: ['date', 'participant_count', 'name'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.bookHomam(args); }
  });

  actions.register({
    name: 'cancel_homam',
    description: 'Cancels an active Homam booking by reference and name.',
    effect: 'irreversible',
    inputSchema: {
      type: 'object',
      properties: {
        reference: { type: 'string', description: 'Booking reference starting with HOM-.' },
        name:      { type: 'string', description: 'Name used when booking.' }
      },
      required: ['reference', 'name'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.cancelHomam(args); }
  });

  actions.register({
    name: 'order_offerings',
    description: 'Adds or updates pre-darshan offerings (items brought into the temple). Items: jasmine garland ₹100, marigold garland ₹80, combo_kit ₹180. Combo kit is auto-added with archana. Pass empty array to clear the entire order.',
    effect: 'write',
    inputSchema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              offering_id: { type: 'string', enum: ['jasmine', 'marigold', 'combo_kit'], description: 'Offering ID.' },
              quantity:    { type: 'integer', minimum: 0, maximum: 20, description: 'Quantity. Use 0 to remove.' }
            },
            required: ['offering_id', 'quantity'],
            additionalProperties: false
          },
          description: 'Items to order. Pass empty array to clear all.'
        }
      },
      required: ['items'],
      additionalProperties: false
    },
    execute({ items }) { return TempleApp.page.orderOfferings(items); }
  });

  actions.register({
    name: 'order_prasadam',
    description: 'Orders post-darshan prasadam collected after darshan as the deity\'s blessing. Items: panchaamirtham ₹100, laddu ₹80/piece, vibhuti free, full_kit ₹220 (saves ₹40). Pass empty array to clear.',
    effect: 'write',
    inputSchema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              prasadam_id: { type: 'string', enum: ['panchaamirtham', 'laddu', 'vibhuti', 'full_kit'], description: 'Prasadam ID.' },
              quantity:    { type: 'integer', minimum: 0, maximum: 20, description: 'Quantity. Use 0 to remove.' }
            },
            required: ['prasadam_id', 'quantity'],
            additionalProperties: false
          },
          description: 'Items to order. Pass empty array to clear all.'
        }
      },
      required: ['items'],
      additionalProperties: false
    },
    execute({ items }) { return TempleApp.page.orderPrasadam(items); }
  });

  actions.register({
    name: 'add_darshan_to_cart',
    description: 'Adds a darshan slot to the cart (does not confirm yet). Call confirm_cart to book everything at once with one reference number.',
    effect: 'write',
    inputSchema: {
      type: 'object',
      properties: {
        darshan_type: { type: 'string', enum: ['free', 'special', 'vip'] },
        slot_id:      { type: 'integer', minimum: 1, maximum: 5 },
        date:         { type: 'string' },
        visitors:     { type: 'integer', minimum: 1, maximum: 50 },
        name:         { type: 'string' },
        contact:      { type: 'string' }
      },
      required: ['darshan_type', 'slot_id', 'date', 'visitors', 'name'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.addDarshanToCart(args); }
  });

  actions.register({
    name: 'add_abhishekam_to_cart',
    description: 'Adds Abhishekam Darshan to the cart. ₹500/person. Max 20/day. Full prasadam kit included.',
    effect: 'write',
    inputSchema: {
      type: 'object',
      properties: {
        date:     { type: 'string' },
        pilgrims: { type: 'integer', minimum: 1, maximum: 20 },
        name:     { type: 'string' },
        contact:  { type: 'string' }
      },
      required: ['date', 'pilgrims', 'name'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.addAbhishekamToCart(args); }
  });

  actions.register({
    name: 'add_archana_to_cart',
    description: 'Adds archana to the cart. ₹30/name + ₹180 combo kit auto-added to offerings.',
    effect: 'write',
    inputSchema: {
      type: 'object',
      properties: {
        names_nakshatras: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            properties: {
              name:      { type: 'string' },
              nakshatra: { type: 'string' }
            },
            required: ['name'],
            additionalProperties: false
          }
        },
        date: { type: 'string' },
        name: { type: 'string' }
      },
      required: ['names_nakshatras', 'date', 'name'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.addArchanaToCart(args); }
  });

  actions.register({
    name: 'add_homam_to_cart',
    description: 'Adds Homam (sacred fire ritual) to the cart. ₹2,500. 6:00am–8:00am. Max 2/day, 6 participants each.',
    effect: 'write',
    inputSchema: {
      type: 'object',
      properties: {
        date:              { type: 'string' },
        participant_count: { type: 'integer', minimum: 1, maximum: 6 },
        participant_names: { type: 'array', items: { type: 'string' } },
        purpose:           { type: 'string' },
        name:              { type: 'string' }
      },
      required: ['date', 'participant_count', 'name'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.addHomamToCart(args); }
  });

  actions.register({
    name: 'remove_from_cart',
    description: 'Removes an item from the cart. type must be one of: darshan, abhishekam, archana, homam.',
    effect: 'write',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['darshan', 'abhishekam', 'archana', 'homam'] }
      },
      required: ['type'],
      additionalProperties: false
    },
    execute({ type }) { return TempleApp.page.removeFromCart(type); }
  });

  actions.register({
    name: 'confirm_cart',
    description: 'Confirms everything in the cart (darshan, abhishekam, archana, homam, offerings, prasadam) as one pilgrimage booking. Generates a single PIL-XXXXX reference. Always call get_temple_state first to show the user the cart contents before confirming.',
    effect: 'irreversible',
    inputSchema: {
      type: 'object',
      properties: {
        name:    { type: 'string', description: 'Lead pilgrim full name.' },
        contact: { type: 'string', description: 'Phone number or email for booking confirmation.' }
      },
      required: ['name', 'contact'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.confirmCart(args); }
  });

  actions.register({
    name: 'cancel_pilgrimage',
    description: 'Cancels an entire pilgrimage booking by its PIL-XXXXX reference and name.',
    effect: 'irreversible',
    inputSchema: {
      type: 'object',
      properties: {
        reference: { type: 'string' },
        name:      { type: 'string' }
      },
      required: ['reference', 'name'],
      additionalProperties: false
    },
    execute(args) { return TempleApp.page.cancelPilgrimage(args); }
  });
}
