import { TempleApp } from './js/temple.js';
import { ChatFollow }  from './chat-follow.js';

export class AssistantMount {
  static GREETING = 'I can book darshan, Abhishekam, archana and Homam — and also arrange your full pilgrimage: heritage guide tours, accommodation at Sri Meenakshi Residency, and airport or railway transport through our partner network. What would you like to do?';

  static DIALOGS = {
    book_darshan: {
      title: 'Book this darshan?',
      sentence: 'We will reserve a darshan slot as shown below. This is a demo — nothing is charged or reserved for real.',
      confirm: 'Book darshan',
      decline: 'Don\'t book'
    },
    cancel_darshan: {
      title: 'Cancel this darshan booking?',
      sentence: 'We will cancel the darshan booking shown below.',
      confirm: 'Cancel booking',
      decline: 'Keep booking'
    },
    book_abhishekam_darshan: {
      title: 'Book Abhishekam Darshan?',
      sentence: 'We will reserve an Abhishekam Darshan slot. Full prasadam kit included. Demo only — nothing is charged.',
      confirm: 'Book Abhishekam Darshan',
      decline: 'Don\'t book'
    },
    cancel_abhishekam_darshan: {
      title: 'Cancel Abhishekam Darshan booking?',
      sentence: 'We will cancel the Abhishekam Darshan booking shown below.',
      confirm: 'Cancel booking',
      decline: 'Keep booking'
    },
    book_archana: {
      title: 'Book this archana?',
      sentence: 'We will book archana for the names below. One combo kit will be added to your offerings. Demo only.',
      confirm: 'Book archana',
      decline: 'Don\'t book'
    },
    cancel_archana: {
      title: 'Cancel this archana booking?',
      sentence: 'We will cancel the archana booking below. The combo kit fee (₹180) is non-refundable once prepared.',
      confirm: 'Cancel archana',
      decline: 'Keep archana'
    },
    book_homam: {
      title: 'Book this Homam?',
      sentence: 'We will book a Homam ceremony at 6:00 am as shown below. Demo only — nothing is charged.',
      confirm: 'Book Homam',
      decline: 'Don\'t book'
    },
    cancel_homam: {
      title: 'Cancel this Homam booking?',
      sentence: 'We will cancel the Homam booking shown below.',
      confirm: 'Cancel Homam',
      decline: 'Keep Homam'
    }
  };

  static async start() {
    const status  = document.querySelector('#assistant-status');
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
    const p = TempleApp.page;
    if (action === 'book_darshan') {
      const r = p.bookDarshan ? null : null; // read-only check not needed — validation is in execute
      return {
        'Type':     args.darshan_type,
        'Slot':     `Slot ${args.slot_id}`,
        'Date':     args.date,
        'Visitors': String(args.visitors),
        'Name':     args.name
      };
    }
    if (action === 'cancel_darshan') {
      const r = p.checkCancelDarshan(args.reference, args.name);
      if (!r.ok) return { refusal: r.reason };
      return { 'Reference': r.booking.reference, 'Type': r.booking.type, 'Slot': r.booking.slot, 'Date': r.booking.date, 'Visitors': String(r.booking.visitors), 'Name': r.booking.name };
    }
    if (action === 'book_abhishekam_darshan') {
      return { 'Date': args.date, 'Pilgrims': String(args.pilgrims), 'Time': '5:00 am – 6:00 am', 'Fee': `₹${500 * args.pilgrims}`, 'Name': args.name };
    }
    if (action === 'book_archana') {
      return { 'Names': args.names_nakshatras.map(n => n.name).join(', '), 'Date': args.date, 'Archana fee': `₹${30 * args.names_nakshatras.length}`, 'Combo kit': '₹180 (auto-added)', 'Name': args.name };
    }
    if (action === 'book_homam') {
      return { 'Date': args.date, 'Time': '6:00 am – 8:00 am', 'Participants': String(args.participant_count), 'Purpose': args.purpose || 'general', 'Fee': '₹2,500', 'Name': args.name };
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
    const ok  = document.createElement('button'); ok.textContent  = content.confirm;
    const no  = document.createElement('button'); no.textContent  = content.decline; no.className = 'assistant-decline';
    ok.addEventListener('click',  dialog.close.bind(dialog, 'confirm'));
    no.addEventListener('click',  dialog.close.bind(dialog, 'decline'));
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
