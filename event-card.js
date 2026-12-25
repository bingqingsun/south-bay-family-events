/* Shared Event Card v1
 *
 * This module is the sole owner of the event-card DOM structure. Page renderers
 * pass their page context and then populate the documented slots; they must not
 * maintain a second <template> copy.
 */
(() => {
  const template = document.createElement('template');
  template.innerHTML = `
    <article class="event-card" data-component="event-card">
      <div class="card-image">
        <span class="event-icon"></span>
        <span class="tag"></span>
        <span class="image-provenance-badge" hidden></span>
        <button class="heart" type="button" aria-label="Save activity">♡</button>
      </div>
      <div class="card-content">
        <h3></h3>
        <div class="card-facts" aria-label="Ages, rating, cost, and registration">
          <span class="fact fact-age"></span>
          <span class="fact fact-rating"></span>
          <span class="fact fact-cost"></span>
          <span class="fact fact-registration"></span>
        </div>
        <p class="distance" hidden></p>
        <p class="description"></p>
        <button class="description-toggle" type="button" hidden></button>
        <div class="details">
          <div class="detail-row time">
            <svg class="detail-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 7v5l3.5 2"></path></svg>
            <div class="time-content"><div class="time-primary"><span class="detail-text"></span><button class="sessions-inline-toggle" type="button" hidden></button></div><ul class="sessions-list" hidden></ul></div>
          </div>
          <div class="detail-row place">
            <svg class="detail-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 20V4h12v16M3 20h18M10 8h1M10 12h1M14 8h1M14 12h1"></path></svg>
            <span class="detail-text"></span>
          </div>
          <div class="detail-row address" hidden>
            <svg class="detail-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5.1-8 11-8 11S4 15.1 4 10a8 8 0 1 1 16 0Z"></path><circle cx="12" cy="10" r="2.5"></circle></svg>
            <span class="detail-text"></span>
            <button class="address-link" type="button" hidden><span class="directions"></span><svg class="directions-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 7l5 5-5 5"></path></svg></button>
          </div>
        </div>
        <a class="source-link" target="_blank" rel="noopener">View activity details <span>→</span></a>
      </div>
    </article>`;

  /**
   * EventCard.render({ eventId, entryPoint }) returns the canonical card
   * fragment. Required slots are: image, tag, title, facts, description,
   * time, place, address, save action, and details action.
   */
  function render({ eventId = '', entryPoint = '' } = {}) {
    const node = template.content.cloneNode(true);
    const card = node.querySelector('.event-card');
    card.dataset.eventId = eventId;
    card.dataset.entryPoint = entryPoint;
    return node;
  }

  // Display a verified multi-day window instead of a misleading start-only date.
  // Series with separate sessions must use the chosen session's dates; the
  // parent event's broad window is not necessarily a continuous event.
  function formatMultiDayRange(event, session, locale = 'en') {
    const hasSessions = Array.isArray(event?.sessions) && event.sessions.length > 0;
    const item = hasSessions ? session : event;
    const parseDay = value => {
      const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})(?=$|[T ])/);
      return match ? { key: match[0], year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) } : null;
    };
    const start = parseDay(item?.dateValue);
    const end = parseDay(item?.endDateValue);
    if (!start || !end || end.key <= start.key) return '';

    const currentYear = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric' }).format(new Date()));
    const showYear = start.year !== currentYear || end.year !== currentYear;
    if (locale === 'zh') {
      const first = `${showYear ? `${start.year}年` : ''}${start.month}月${start.day}日`;
      const last = `${start.year !== end.year ? `${end.year}年` : ''}${end.month}月${end.day}日`;
      return `${first} – ${last}`;
    }
    const month = value => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short' })
      .format(new Date(Date.UTC(value.year, value.month - 1, value.day, 12)));
    const first = `${month(start)} ${start.day}`;
    const last = start.year === end.year && start.month === end.month
      ? String(end.day) : `${month(end)} ${end.day}`;
    if (start.year !== end.year) return `${first}, ${start.year} – ${month(end)} ${end.day}, ${end.year}`;
    return `${first} – ${last}${showYear ? `, ${end.year}` : ''}`;
  }


  // Convert only actual US Ticketmaster event/artist URLs. Canonical source
  // data is untouched, so daily refresh, deduplication and link checks stay intact.
  const affiliateBase = 'https://ticketmaster.evyy.net/c/7721109/264167/4272';
  function ticketmasterDestination(value) {
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:' || url.username || url.password || url.port ||
          !['www.ticketmaster.com', 'ticketmaster.com'].includes(url.hostname) ||
          !new RegExp('/(?:event/[a-z0-9]+|artist/[0-9]+)/?$', 'i').test(url.pathname)) return '';
      return url.href;
    } catch { return ''; }
  }
  function affiliateUrl(value) {
    const target = ticketmasterDestination(value);
    return target ? affiliateBase + '?u=' + encodeURIComponent(target) + '&partnerpropertyid=8807268' : '';
  }
  const verifiedTickets = new Map((window.SBFF_TICKETMASTER_LINKS || []).map(record => [
    record.eventId + '|' + record.date, record
  ]));
  function ticketUrl(event, session = event) {
    const hasSessions = Array.isArray(event.sessions) && event.sessions.length > 0;
    // Never use a different session's ticket as fallback.
    const direct = ticketmasterDestination(session.url) || ticketmasterDestination(session.registrationSource);
    if (direct) return direct;
    if (!hasSessions) {
      const single = ticketmasterDestination(event.url) || ticketmasterDestination(event.registrationSource);
      if (single) return single;
    }
    const start = String(session.dateValue || '').slice(0, 16);
    const record = verifiedTickets.get(event.id + '|' + start);
    if (record && record.title === event.title && record.source === event.url) {
      return ticketmasterDestination('https://www.ticketmaster.com/event/' + record.ticket);
    }
    return '';
  }
  let disclosureSequence = 0;
  function createDisclosure(locale) {
    const zh = locale === 'zh';
    const wrapper = document.createElement('span');
    wrapper.className = 'affiliate-disclosure';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'affiliate-disclosure-trigger';
    button.innerHTML = (zh ? '佣金链接' : 'Paid link') + ' <span class="affiliate-info-icon" aria-hidden="true">ⓘ</span>';
    const panel = document.createElement('span');
    panel.id = 'affiliate-info-' + (++disclosureSequence);
    panel.className = 'affiliate-disclosure-panel';
    panel.textContent = zh ? '通过此链接购买门票，SBFF 可能获得佣金。' :
      'SBFF may earn a commission if you buy tickets through this link.';
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-describedby', panel.id);
    wrapper.append(button, panel);

    // Native popovers avoid clipping by the card's overflow and dismiss on
    // outside clicks or Escape. Fall back to inline text on older browsers.
    const native = typeof panel.showPopover === 'function';
    if (native) {
      panel.setAttribute('popover', 'auto');
      button.setAttribute('popovertarget', panel.id);
    } else panel.hidden = true;
    let pinned = false;
    let hideTimer;
    const cancelHide = () => window.clearTimeout(hideTimer);
    const open = () => native ? panel.matches(':popover-open') : !panel.hidden;
    const sync = () => button.setAttribute('aria-expanded', String(open()));
    function show() {
      cancelHide();
      if (open()) return;
      if (native) {
        panel.showPopover();
        const anchor = button.getBoundingClientRect();
        const bounds = panel.getBoundingClientRect();
        const inset = 8;
        panel.style.left = Math.max(inset, Math.min(anchor.right - bounds.width, window.innerWidth - bounds.width - inset)) + 'px';
        panel.style.top = (anchor.top >= bounds.height + 12
          ? anchor.top - bounds.height - 6
          : Math.max(inset, Math.min(anchor.bottom + 6, window.innerHeight - bounds.height - inset))) + 'px';
      } else panel.hidden = false;
      sync();
    }
    function hide() {
      cancelHide();
      pinned = false;
      if (open()) {
        if (native) panel.hidePopover();
        else panel.hidden = true;
      }
      sync();
    }
    button.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') show(); });
    const scheduleHide = event => {
      if (event.pointerType === 'mouse' && !pinned) {
        cancelHide();
        hideTimer = window.setTimeout(hide, 180);
      }
    };
    button.addEventListener('pointerleave', scheduleHide);
    panel.addEventListener('pointerenter', cancelHide);
    panel.addEventListener('pointerleave', scheduleHide);
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) show(); });
    button.addEventListener('blur', () => { if (!pinned) hide(); });
    button.addEventListener('click', event => {
      event.preventDefault();
      if (pinned && open()) hide();
      else { pinned = true; show(); }
    });
    button.addEventListener('keydown', event => {
      if (event.key === 'Escape') { hide(); event.stopPropagation(); }
    });
    if (native) panel.addEventListener('toggle', () => {
      if (!open()) pinned = false;
      sync();
    });
    return wrapper;
  }
  function setTicketAnchor(anchor, target, event, session, locale, analytics) {
    anchor.href = affiliateUrl(target);
    anchor.target = '_blank';
    anchor.rel = 'noopener sponsored';
    anchor.addEventListener('click', () => window.trackAnalyticsEvent?.('outbound_event_click', {
      ...analytics, event_id: event.id, session_id: session.id || event.id,
      link_resolution: 'affiliate', ticket_provider: 'ticketmaster'
    }));
  }
  function configureTicketLink(node, { event, session = event, locale = 'en', analytics = {} }) {
    const source = node.querySelector('.source-link');
    const target = ticketUrl(event, session);
    if (!target) {
      if (event.sessions?.length && ticketmasterDestination(source.getAttribute('href'))) {
        source.hidden = true;
        source.removeAttribute('href');
      }
      return;
    }
    const directSource = ticketmasterDestination(source.getAttribute('href'));
    const link = directSource ? source : document.createElement('a');
    if (!directSource) {
      link.className = 'source-link affiliate-ticket-link';
      source.after(link);
    }
    link.hidden = false;
    link.textContent = locale === 'zh' ? '购买门票（Ticketmaster） →' : 'Buy tickets (Ticketmaster) →';
    setTicketAnchor(link, target, event, session, locale, analytics);
    const purchaseRow = document.createElement('div');
    purchaseRow.className = 'affiliate-ticket-row' + (directSource ? ' affiliate-primary' : '');
    link.before(purchaseRow);
    purchaseRow.append(link, createDisclosure(locale));
  }
  function configureSessionTicket(node, row, link, { event, session, locale = 'en', analytics = {} }) {
    const target = ticketUrl(event, session);
    if (!target) {
      if (ticketmasterDestination(link.getAttribute('href'))) link.removeAttribute('href');
      return;
    }
    const ticketLink = ticketmasterDestination(link.getAttribute('href')) ? link : document.createElement('a');
    if (ticketLink !== link) {
      row.append(document.createTextNode(' · '), ticketLink);
      ticketLink.textContent = locale === 'zh' ? '购票' : 'Tickets';
    } else ticketLink.textContent += locale === 'zh' ? ' · 购票' : ' · Tickets';
    setTicketAnchor(ticketLink, target, event, session, locale, analytics);
    ticketLink.after(createDisclosure(locale));
  }

  window.SBFFEventCard = Object.freeze({ render, formatMultiDayRange, affiliateUrl, ticketUrl, configureTicketLink, configureSessionTicket });
})();
