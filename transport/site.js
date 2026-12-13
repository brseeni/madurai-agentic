import { TransportApp, AIRPORT_VEHICLES, RAILWAY_VEHICLES, BUS_VEHICLES, SIGHTSEEING_VEHICLES, TRANSFER_TYPES } from './js/transport.js';
import { ChatFollow } from './chat-follow.js';

export class AssistantMount {
  static GREETING = 'I can quote fares for airport, railway station or bus stand transfers and local sightseeing, then book or cancel a transfer for you.';

  static DIALOGS = {
    book_transfer: {
      title: 'Book this transfer?',
      sentence: 'We will reserve a vehicle as shown below. This is a demo — nothing is charged or reserved for real.',
      confirm: 'Book transfer',
      decline: "Don't book"
    },
    cancel_transfer: {
      title: 'Cancel this transfer booking?',
      sentence: 'We will cancel the transfer booking shown below.',
      confirm: 'Cancel booking',
      decline: 'Keep booking'
    }
  };

  static async start() {
    const status   = document.querySelector('#assistant-status');
    const siteBase = new URL('./', import.meta.url).href;
    try {
      const { boot } = await import('./runtime/index.js');
      const booted = await boot('#agent-app', {
        originUrl:        siteBase,
        sandboxWorkerUrl: new URL('runtime/sandbox-worker.js', siteBase).href
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview  = booted.engine.onActionConfirm;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onActionConfirm = AssistantMount.review;
      booted.engine.onConsent       = AssistantMount.consent;
      ChatFollow.start(document.querySelector('#agent-app'));
      const needsKey = !booted.engine.mockLLM && (!booted.engine.byokKey || booted.engine.byokKey === 'demo');
      status.textContent = needsKey
        ? 'Assistant needs your AI provider key. Add it in AI model settings below.'
        : 'Assistant connected to this page.';
      if (!needsKey) AssistantMount.greet();
      return booted.engine;
    } catch (err) {
      status.textContent = 'The assistant could not load. You can still use the page directly.';
      console.error('Assistant startup failed', err);
      return null;
    }
  }

  static greet() {
    const first = document.querySelector('#ns-msgs .ns-msg.bot');
    if (first) first.textContent = AssistantMount.GREETING;
  }

  static async review(items) {
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation — ask the assistant to do that on its own.`);
        }
      }
    }
    const own = items.length === 1 && items[0].origin === pageOrigin;
    let confirmed;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) throw new Error(content.refusal);
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    AssistantMount.keepFocusInChat();
    return decision;
  }

  static focusConsentCard() {
    const cards = document.querySelectorAll('#ns-msgs .ns-consent');
    const card  = cards[cards.length - 1];
    const title = card ? card.querySelector('.ns-consent-title') : null;
    if (!title) return;
    card.setAttribute('role', 'group');
    card.setAttribute('aria-label', title.textContent);
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest('#agent-app')) return;
    title.tabIndex = -1;
    title.focus();
  }

  static dialogContent(item) {
    let details = {};
    try { details = AssistantMount.reviewDetails(item.action, item.arguments) || {}; }
    catch (err) { console.error('Could not build dialog details', err); }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`
    };
  }

  static reviewDetails(action, args) {
    if (action === 'book_transfer') {
      const isSight = args.transfer_type === 'sightseeing';
      const list = isSight ? SIGHTSEEING_VEHICLES
        : { airport: AIRPORT_VEHICLES, railway: RAILWAY_VEHICLES, bus: BUS_VEHICLES }[args.transfer_type];
      const v = list?.find(v => v.id === args.vehicle_id);
      let priceStr = '';
      if (v) {
        if (isSight) priceStr = `₹${args.trip_type === 'full_day' ? v.full_day : v.half_day}`;
        else priceStr = `₹${args.trip_type === 'return' ? v.return_fare : v.one_way}`;
      }
      return {
        'Transfer':  TRANSFER_TYPES[args.transfer_type]?.label || args.transfer_type,
        'Vehicle':   v?.label || args.vehicle_id,
        'Trip type': args.trip_type,
        'Date':      args.date,
        'Time':      args.time || '—',
        'Pickup':    args.pickup_point || '—',
        'Fare':      priceStr,
        'Name':      args.name
      };
    }
    if (action === 'cancel_transfer') {
      const r = TransportApp.page.checkCancelTransfer(args.reference, args.name);
      if (!r.ok) return { refusal: r.reason };
      return {
        'Reference': r.booking.reference,
        'Transfer':  r.booking.transfer,
        'Vehicle':   r.booking.vehicle,
        'Date':      r.booking.date,
        'Time':      r.booking.time || '—',
        'Fare':      r.booking.price,
        'Name':      r.booking.name
      };
    }
    return {};
  }

  static openDialog(content, resolve) {
    const dialog = document.createElement('dialog');
    dialog.className = 'assistant-review';
    dialog.setAttribute('aria-labelledby', 'assistant-review-title');
    const heading   = document.createElement('h2');
    heading.id      = 'assistant-review-title';
    heading.textContent = content.title;
    heading.tabIndex    = -1;
    heading.autofocus   = true;
    const sentence = document.createElement('p');
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const exact      = document.createElement('details');
    const exactLabel = document.createElement('summary');
    exactLabel.textContent = 'Technical details';
    const exactText  = document.createElement('pre');
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    const entries = Object.entries(content.details || {});
    if (entries.length) {
      const dl = document.createElement('dl');
      for (const [label, value] of entries) {
        const dt = document.createElement('dt'); dt.textContent = label;
        const dd = document.createElement('dd'); dd.textContent = String(value);
        dl.append(dt, dd);
      }
      dialog.append(dl);
    } else {
      exact.open = true;
    }
    const ok = document.createElement('button'); ok.textContent = content.confirm;
    const no = document.createElement('button'); no.textContent = content.decline; no.className = 'assistant-decline';
    ok.addEventListener('click', dialog.close.bind(dialog, 'confirm'));
    no.addEventListener('click', dialog.close.bind(dialog, 'decline'));
    dialog.addEventListener('close', AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, ok, no);
    document.body.append(dialog);
    dialog.showModal();
  }

  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === 'confirm');
  }

  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null)
      document.querySelector('#ns-input')?.focus();
  }
}

if (typeof window !== 'undefined') await AssistantMount.start();
