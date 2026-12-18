export const AIRPORT_VEHICLES = [
  { id: 'hatchback', label: 'Hatchback', capacity: 'Up to 3 passengers', one_way: 800,  return_fare: 1400 },
  { id: 'sedan',     label: 'Sedan',     capacity: 'Up to 4 passengers', one_way: 1000, return_fare: 1800 },
  { id: 'suv',       label: 'SUV',       capacity: 'Up to 6 passengers', one_way: 1400, return_fare: 2400 }
];

export const RAILWAY_VEHICLES = [
  { id: 'cab', label: 'Cab', capacity: 'Up to 4 passengers', one_way: 400, return_fare: 700 }
];

export const BUS_VEHICLES = [
  { id: 'cab', label: 'Cab', capacity: 'Up to 4 passengers', one_way: 300, return_fare: null }
];

export const SIGHTSEEING_VEHICLES = [
  { id: 'hatchback', label: 'Hatchback', half_day: 1600, full_day: 3000 },
  { id: 'sedan',     label: 'Sedan',     half_day: 2000, full_day: 3600 },
  { id: 'suv',       label: 'SUV',       half_day: 2800, full_day: 5000 }
];

export const TRANSFER_TYPES = {
  airport:     { label: 'Airport Transfer',         location: 'Madurai Airport',       distance: '12 km from temple', vehicles: AIRPORT_VEHICLES },
  railway:     { label: 'Railway Station Transfer', location: 'Madurai Junction',       distance: '2 km from temple',  vehicles: RAILWAY_VEHICLES },
  bus:         { label: 'Bus Stand Transfer',        location: 'Central Bus Stand',      distance: '1 km from temple',  vehicles: BUS_VEHICLES },
  sightseeing: { label: 'Local Sightseeing',         location: 'Temple / hotel',         distance: 'Half day up to 50 km · Full day up to 100 km', vehicles: SIGHTSEEING_VEHICLES }
};

const genRef = () => 'SMT-' + Math.random().toString(36).slice(2, 7).toUpperCase();

const S = { orders: [] };

function selectVehicles(transfer_type, passengers, trip_type) {
  const isReturn = trip_type === 'return';
  const isFullDay = trip_type === 'full_day';
  if (transfer_type === 'railway' || transfer_type === 'bus') {
    const price = transfer_type === 'bus' ? 300 : (isReturn ? 700 : 400);
    const count = Math.ceil(passengers / 4);
    return Array.from({ length: count }, (_, i) => ({
      id: 'cab', label: 'Cab',
      passengers: i < count - 1 ? 4 : passengers - (count - 1) * 4,
      price
    }));
  }
  if (transfer_type === 'airport') {
    if (passengers > 6) {
      const count = Math.ceil(passengers / 6);
      return Array.from({ length: count }, (_, i) => ({
        id: 'suv', label: 'SUV',
        passengers: i < count - 1 ? 6 : passengers - (count - 1) * 6,
        price: isReturn ? 2400 : 1400
      }));
    }
    if (passengers <= 3) return [{ id: 'hatchback', label: 'Hatchback', passengers, price: isReturn ? 1400 : 800 }];
    if (passengers <= 4) return [{ id: 'sedan',     label: 'Sedan',     passengers, price: isReturn ? 1800 : 1000 }];
    return [{ id: 'suv', label: 'SUV', passengers, price: isReturn ? 2400 : 1400 }];
  }
  if (transfer_type === 'sightseeing') {
    if (passengers > 6) {
      const count = Math.ceil(passengers / 6);
      return Array.from({ length: count }, (_, i) => ({
        id: 'suv', label: 'SUV',
        passengers: i < count - 1 ? 6 : passengers - (count - 1) * 6,
        price: isFullDay ? 5000 : 2800
      }));
    }
    if (passengers <= 3) return [{ id: 'hatchback', label: 'Hatchback', passengers, price: isFullDay ? 3000 : 1600 }];
    if (passengers <= 4) return [{ id: 'sedan',     label: 'Sedan',     passengers, price: isFullDay ? 3600 : 2000 }];
    return [{ id: 'suv', label: 'SUV', passengers, price: isFullDay ? 5000 : 2800 }];
  }
  return [];
}

export class TransportApp {
  static get page() { return TransportPage; }
}

const TransportPage = {
  getState() {
    return {
      airport_transfers:   AIRPORT_VEHICLES,
      railway_transfers:   RAILWAY_VEHICLES,
      bus_transfers:       BUS_VEHICLES,
      sightseeing:         SIGHTSEEING_VEHICLES,
      active_bookings:     S.orders.filter(o => !o.cancelled),
      today:               new Date().toISOString().slice(0, 10),
      outstation_note:     'Rameshwaram (170 km) and Kodaikanal (120 km) available on request — contact us directly for a quote.',
      note:                'Demo portal: bookings are simulated in page memory only. Cleared on refresh.'
    };
  },

  quoteTransfer({ transfer_type, vehicle_id, trip_type }) {
    const isSight = transfer_type === 'sightseeing';
    const list = isSight
      ? SIGHTSEEING_VEHICLES
      : { airport: AIRPORT_VEHICLES, railway: RAILWAY_VEHICLES, bus: BUS_VEHICLES }[transfer_type];

    if (!list) return { ok: false, reason: `Unknown transfer type: ${transfer_type}. Valid: airport, railway, bus, sightseeing.` };
    const v = list.find(v => v.id === vehicle_id);
    if (!v) return { ok: false, reason: `Unknown vehicle "${vehicle_id}" for ${transfer_type}.` };

    if (isSight) {
      return {
        ok: true,
        transfer_type: 'sightseeing',
        vehicle: v.label,
        half_day: `₹${v.half_day} (4 hrs, up to 50 km)`,
        full_day: `₹${v.full_day} (8 hrs, up to 100 km)`,
        price: trip_type === 'full_day' ? `₹${v.full_day}` : `₹${v.half_day}`
      };
    }

    const isReturn = trip_type === 'return';
    if (isReturn && v.return_fare == null)
      return { ok: false, reason: 'Bus stand transfers are one-way only. No return fare available.' };
    return {
      ok: true,
      transfer_type,
      location: TRANSFER_TYPES[transfer_type]?.location,
      distance: TRANSFER_TYPES[transfer_type]?.distance,
      vehicle:  v.label,
      capacity: v.capacity,
      trip_type: trip_type || 'one_way',
      price:    `₹${isReturn ? v.return_fare : v.one_way}`
    };
  },

  bookTransfer({ transfer_type, vehicle_id, trip_type, date, time, pickup_point, name, contact }) {
    const isSight = transfer_type === 'sightseeing';
    const list = isSight
      ? SIGHTSEEING_VEHICLES
      : { airport: AIRPORT_VEHICLES, railway: RAILWAY_VEHICLES, bus: BUS_VEHICLES }[transfer_type];

    if (!list) return { ok: false, reason: `Unknown transfer type: ${transfer_type}.` };
    const v = list.find(v => v.id === vehicle_id);
    if (!v) return { ok: false, reason: `Unknown vehicle "${vehicle_id}" for ${transfer_type}.` };

    let price;
    if (isSight) {
      price = trip_type === 'full_day' ? v.full_day : v.half_day;
    } else {
      if (trip_type === 'return' && v.return_fare == null)
        return { ok: false, reason: 'Bus stand transfers are one-way only.' };
      price = trip_type === 'return' ? v.return_fare : v.one_way;
    }

    const ref       = genRef();
    const typeLabel = TRANSFER_TYPES[transfer_type]?.label || transfer_type;
    const location  = TRANSFER_TYPES[transfer_type]?.location || '';
    const distance  = TRANSFER_TYPES[transfer_type]?.distance || '';

    S.orders.push({
      ref,
      transfers: [{
        transfer_type, vehicle_id, vehicle: v.label,
        capacity: isSight ? null : v.capacity,
        trip_type: trip_type || 'one_way',
        date, time: time || '', pickup_point: pickup_point || '',
        price, typeLabel, location, distance, passengers: null
      }],
      name, contact: contact || '', total: price, cancelled: false
    });

    return {
      ok:          true,
      reference:   ref,
      transfer:    typeLabel,
      location,
      distance,
      vehicle:     v.label,
      capacity:    isSight ? null : v.capacity,
      trip_type:   trip_type || 'one_way',
      date,
      time:        time || '',
      pickup_point: pickup_point || '',
      name,
      price:       `₹${price}`
    };
  },

  bookTransfersOrder({ transfers, name, contact }) {
    if (!transfers || !transfers.length) return { ok: false, reason: 'At least one transfer required.' };
    const ref = genRef();
    const bookedLegs = [];
    let total = 0;
    for (const t of transfers) {
      const rawTrip = (t.trip_type || 'one_way').toLowerCase().replace(/-/g, '_');
      const { transfer_type, passengers = 1, date, time, pickup_point } = t;
      const trip_type = ['return', 'half_day', 'full_day'].includes(rawTrip) ? rawTrip : 'one_way';
      const pax = parseInt(passengers) || 1;
      const vehicles = selectVehicles(transfer_type, pax, trip_type);
      if (!vehicles.length) return { ok: false, reason: `Unknown transfer type: ${transfer_type}. Valid: airport, railway, bus, sightseeing.` };
      const typeLabel = TRANSFER_TYPES[transfer_type]?.label || transfer_type;
      for (const v of vehicles) {
        bookedLegs.push({
          transfer_type, vehicle_id: v.id, vehicle: v.label, passengers: v.passengers,
          trip_type: trip_type || 'one_way', date, time: time || '',
          pickup_point: pickup_point || '', price: v.price, typeLabel
        });
        total += v.price;
      }
    }
    S.orders.push({ ref, transfers: bookedLegs, name, contact: contact || '', total, cancelled: false });
    return {
      ok: true, reference: ref, name,
      transfers: bookedLegs.map(t => ({
        transfer: t.typeLabel, vehicle: t.vehicle, passengers: t.passengers,
        trip_type: t.trip_type, date: t.date, time: t.time,
        pickup_point: t.pickup_point, price: `₹${t.price}`
      })),
      total: `₹${total}`
    };
  },

  cancelTransfer({ reference, name }) {
    const o = S.orders.find(o => o.ref === reference && !o.cancelled);
    if (!o) return { ok: false, reason: `No active booking with reference ${reference}.` };
    if (o.name.toLowerCase() !== name.toLowerCase()) return { ok: false, reason: 'Name does not match.' };
    o.cancelled = true;
    return { ok: true, reference, message: 'Transfer booking cancelled.' };
  },

  checkCancelTransfer(reference, name) {
    const o = S.orders.find(o => o.ref === reference && !o.cancelled);
    if (!o) return { ok: false, reason: `No active booking with reference ${reference}.` };
    if (o.name.toLowerCase() !== name.toLowerCase()) return { ok: false, reason: 'Name does not match.' };
    return {
      ok: true,
      booking: {
        reference: o.ref,
        transfers: o.transfers.map(t => `${t.typeLabel} ${t.vehicle} ${t.date}${t.time ? ' at '+t.time : ''}`).join('; '),
        total: `₹${o.total}`, name: o.name
      }
    };
  }
};
