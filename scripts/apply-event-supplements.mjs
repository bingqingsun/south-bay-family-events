import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { EVENT_SUMMARY_VERSION } from './event-summary-engine.mjs';
import { isStillActive, pacificNowValue } from './lib/event-lifecycle.mjs';

const eventsUrl = new URL('../data/events.json', import.meta.url);
const supplementsUrl = new URL('../data/event-supplements.json', import.meta.url);
const sourcesUrl = new URL('../data/sources.json', import.meta.url);

// Manual supplements are intentionally reapplied after every canonical refresh so verified one-off events persist.

const CATEGORY_META = Object.freeze({
  sports: { icon: '⚽', color: '#dce7fa', tag: '体育与比赛' },
  outdoor: { icon: '🌿', color: '#d8eee0', tag: '户外自然' },
  arts: { icon: '🎨', color: '#ffd9bd', tag: '艺术与创作' },
  museums: { icon: '🏛️', color: '#ece5d8', tag: '博物馆与展览' },
  play: { icon: '🎈', color: '#ffe9a8', tag: '故事与玩乐' },
  shows: { icon: '🎭', color: '#f0def2', tag: '演出与表演' },
  learning: { icon: '🔭', color: '#dce7fa', tag: '学习与 STEM' },
  community: { icon: '🤝', color: '#dceeea', tag: '社区与家庭' }
});

function normalizeTitle(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function titleWordSignature(value) {
  return normalizeTitle(value).split(/\s+/).filter(Boolean).sort().join(' ');
}

function dateKey(value) {
  return String(value || '').match(/^(\d{4}-\d{2}-\d{2})/)?.[1] || '';
}

function canonicalCost(item) {
  const label = String(item.costLabel || '').trim();
  const explicitStatus = String(item.costStatus || '').trim();
  const allowed = new Set(['unknown', 'free', 'paid', 'donation', 'variable']);
  let status = allowed.has(explicitStatus) ? explicitStatus : '';

  if (!status) {
    if (!label || label === '费用未注明') status = 'unknown';
    else if (label === '免费') status = 'free';
    else if (label === '建议捐赠') status = 'donation';
    else if (label === '会员／非会员价格见详情') status = 'variable';
    else if (label === '需付费／价格见详情' || /^\$\s*\d/.test(label) || /\$\s*\d/.test(label)) status = 'paid';
    else status = 'unknown';
  }

  const resolvedLabel = label || (status === 'unknown' ? '费用未注明' : '');
  const source = status === 'unknown'
    ? ''
    : String(item.costSource || 'Official organizer or ticketing source').trim();
  const evidence = status === 'unknown' ? '' : String(item.costEvidence || '').trim();

  return { costStatus: status, costLabel: resolvedLabel, costSource: source, costEvidence: evidence };
}

function canonicalRegistration(item, fallback = {}) {
  const allowed = new Set(['unknown', 'required', 'recommended', 'not-required', 'walk-in', 'full']);
  const requested = String(item.registrationStatus || fallback.registrationStatus || '').trim();
  const status = allowed.has(requested) ? requested : 'unknown';
  const source = status === 'unknown'
    ? ''
    : String(item.registrationSource || fallback.registrationSource || '').trim();
  const evidence = status === 'unknown'
    ? ''
    : String(item.registrationEvidence || fallback.registrationEvidence || '').trim();
  return { registrationStatus: status, registrationSource: source, registrationEvidence: evidence };
}

function canonicalSupplement(item) {
  const raw = String(item.sourceDescriptionRaw || item.description || '').replace(/\s+/g, ' ').trim();
  const description = String(item.description || '').replace(/\s+/g, ' ').trim();
  const type = item.type || 'community';
  const meta = CATEGORY_META[type] || CATEGORY_META.community;
  const verifiedAt = item.verifiedAt || new Date().toISOString();
  const verifiedImage = String(item.image || '').trim();
  const cost = canonicalCost(item);
  const registration = canonicalRegistration(item);
  return {
    id: item.id,
    title: item.title,
    dateValue: item.dateValue,
    endDateValue: item.endDateValue || '',
    time: '',
    description,
    parentSummary: description,
    sourceDescriptionRaw: raw,
    sourceDescriptionHash: createHash('sha256').update(raw).digest('hex'),
    summaryStatus: 'manual_verified',
    summaryVersion: EVENT_SUMMARY_VERSION,
    summaryVerifiedAt: verifiedAt,
    summaryMethod: 'manual_verified',
    summaryQuality: 'manual_verified',
    summaryEvidence: raw,
    image: verifiedImage,
    ...(verifiedImage ? {
      imageStatus: 'official',
      imageProvenance: {
        source: 'curated-manual',
        method: 'manual_verified',
        sourceUrl: item.imageSourceUrl || item.url,
        verifiedAt,
        score: 100,
        evidence: 'organizer-event-image'
      }
    } : {}),
    place: item.place || '',
    address: item.address || '',
    city: item.city || '',
    source: item.source || '',
    url: item.url || '',
    ageMin: Number.isFinite(item.ageMin) ? item.ageMin : null,
    ageMax: Number.isFinite(item.ageMax) ? item.ageMax : null,
    ageLabel: item.ageLabel || '',
    ageSource: item.ageSource || '',
    audienceStatus: item.ageSource ? 'organizer-confirmed' : 'not-confirmed',
    ...cost,
    ...registration,
    type,
    icon: meta.icon,
    color: meta.color,
    tag: meta.tag,
    format: item.format || 'program',
    seasonalTheme: item.seasonalTheme || '',
    ...(item.ticketOnSaleAt ? { ticketOnSaleAt: item.ticketOnSaleAt } : {}),
    sessions: Array.isArray(item.sessions) ? item.sessions : [],
    verification: 'manual-verified',
    refreshStatus: 'verified-supplement',
    linkSource: 'manual_verified'
  };
}

function mergeVerifiedReplacement(existing, supplement) {
  const verified = canonicalSupplement({ ...supplement, id: existing.id || supplement.id });
  // A reviewed seed must not reopen an event that the live official feed
  // now reports as full.
  const registration = existing.registrationStatus === 'full'
    ? canonicalRegistration(existing)
    : canonicalRegistration(supplement, existing);
  const sameOccurrence = dateKey(existing.dateValue) === dateKey(verified.dateValue);
  // An annual landing-page parser may know the correct day but not the time,
  // while a manually verified detail has precise start times and multi-day sessions.
  // Only upgrade date precision for the SAME occurrence; do not replace newer
  // recurrence dates reported by a live official calendar.
  const verifiedStartIsPrecise = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(verified.dateValue);
  const existingStartIsDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(existing.dateValue || '');
  const replaceDateTime = supplement.replaceDateTime === true;
  const startDateValue = replaceDateTime ? verified.dateValue
    : sameOccurrence && existingStartIsDateOnly && verifiedStartIsPrecise
    ? verified.dateValue : existing.dateValue || verified.dateValue;
  const hasVerifiedEnd = Boolean(verified.endDateValue);
  const broadDefaultEnd = /T23:59:59$/.test(existing.endDateValue || '');
  const verifiedSpansFurther = hasVerifiedEnd && dateKey(verified.endDateValue) > dateKey(existing.endDateValue);
  const endDateValue = replaceDateTime ? verified.endDateValue
    : sameOccurrence && hasVerifiedEnd && (broadDefaultEnd || verifiedSpansFurther)
    ? verified.endDateValue : existing.endDateValue || verified.endDateValue;
  const image = supplement.image || existing.image || '';
  const merged = {
    ...existing,
    ...verified,
    ...registration,
    id: existing.id || supplement.id,
    legacyIds: [...new Set([...(existing.legacyIds || []), supplement.id].filter(Boolean))],
    // Preserve canonical recurrence/session timing gathered by the live source
    // when replacing a recurring event whose supplement verification date may
    // refer to a different occurrence of the same official series.
    dateValue: startDateValue,
    endDateValue,
    sessions: replaceDateTime
      ? verified.sessions
      : Array.isArray(existing.sessions) && existing.sessions.length ? existing.sessions : verified.sessions,
    image,
    imagePresentation: existing.imagePresentation || '',
    imageBackground: existing.imageBackground || ''
  };
  if (supplement.image) {
    delete merged.imageFailureReason;
    delete merged.generatedImage;
  }
  return merged;
}


export function applyCuratedImageOverrides(events, sources) {
  const output = Array.isArray(events) ? events.map((event) => ({ ...event })) : [];
  let applied = 0;

  for (const source of sources || []) {
    for (const item of source.events || []) {
      if (!item?.image) continue;
      const targetTitle = normalizeTitle(item.title);
      const targetDate = dateKey(item.dateValue);

      const targetSource = String(source.name || '').trim();

      for (let index = 0; index < output.length; index += 1) {
        const event = output[index];
        if (normalizeTitle(event.title) !== targetTitle) continue;
        if (targetDate && dateKey(event.dateValue) !== targetDate) continue;
        if (targetSource && String(event.source || '').trim() !== targetSource) continue;

        const override = typeof item.imageOverride === 'object' ? item.imageOverride : {};
        output[index] = {
          ...event,
          image: item.image,
          imageStatus: 'official',
          imageFailureReason: '',
          imageProvenance: {
            source: 'curated-manual',
            method: 'manual_verified',
            sourceUrl: override.sourceUrl || source.feedUrl || event.url || '',
            verifiedAt: override.verifiedAt || new Date().toISOString(),
            score: 100,
            evidence: override.evidence || 'first-party-curated-official-image'
          }
        };
        applied += 1;
      }
    }
  }

  return { events: output, applied };
}

export function mergeEventSupplements(events, supplements, { now = pacificNowValue() } = {}) {
  const output = Array.isArray(events)
    ? events.filter((event) => isStillActive(event, now)).map((event) => ({ ...event }))
    : [];
  for (const item of supplements || []) {
    if (!item?.id || !item?.title || !item?.dateValue || !item?.url) continue;
    if (item.replaceDateTime === true && !isStillActive(canonicalSupplement(item), now)) continue;
    // A verified parent festival can subsume a separately listed affiliate
    // activity. Match exact official URL, title AND occurrence day, not a
    // fuzzy title or venue; retain saved-event IDs but publish one card.
    const aliases = Array.isArray(item.replaceAliases) ? item.replaceAliases : [];
    const aliasLegacyIds = [];
    if (item.replaceExisting === true && isStillActive(canonicalSupplement(item), now)) {
      for (let index = output.length - 1; index >= 0; index -= 1) {
        const existing = output[index];
        if (aliases.some(alias => alias.url && alias.title && alias.dateValue
          && existing.url === alias.url
          && normalizeTitle(existing.title) === normalizeTitle(alias.title)
          && dateKey(existing.dateValue) === dateKey(alias.dateValue))) {
          aliasLegacyIds.push(existing.id, ...(existing.legacyIds || []));
          output.splice(index, 1);
        }
      }
    }
    const targetTitle = normalizeTitle(item.title);
    const targetTitleWords = titleWordSignature(item.title);
    const targetDate = dateKey(item.dateValue);
    // An edited editorial seed can acquire the official title/detail URL.
    // Remove its earlier spelling before matching the live canonical event.
    const renamedSeedIndex = output.findIndex(event =>
      event.id === item.id && normalizeTitle(event.title) !== targetTitle
    );
    if (renamedSeedIndex >= 0) output.splice(renamedSeedIndex, 1);


    // A manual supplement can outlive the gap it was created to cover.
    // If the live official source later publishes the same activity with the
    // same title words in a different order, keep the live canonical record
    // instead of creating/replacing it with a second manually named card.
    const reorderedTitleIndex = output.findIndex((event) =>
      String(event.source || '') === String(item.source || '')
      && dateKey(event.dateValue) === targetDate
      && normalizeTitle(event.title) !== targetTitle
      && titleWordSignature(event.title) === targetTitleWords
    );
    if (reorderedTitleIndex >= 0) {
      const existing = output[reorderedTitleIndex];
      existing.legacyIds = [...new Set([...(existing.legacyIds || []), item.id].filter(Boolean))];
      continue;
    }

    const existingIndex = output.findIndex((event) => {
      const sameTitleAndDate = normalizeTitle(event.title) === targetTitle && dateKey(event.dateValue) === targetDate;
      const sameUrlAndDate = event.url === item.url && dateKey(event.dateValue) === targetDate;
      const sameVerifiedCanonicalUrl = item.replaceExisting === true && event.url === item.url;
      return sameTitleAndDate || sameUrlAndDate || sameVerifiedCanonicalUrl;
    });
    if (existingIndex >= 0) {
      const existing = output[existingIndex];
      if (item.replaceExisting === true) {
        output[existingIndex] = mergeVerifiedReplacement(existing, item);
        if (aliasLegacyIds.length) output[existingIndex].legacyIds = [...new Set([...(output[existingIndex].legacyIds || []), ...aliasLegacyIds].filter(Boolean))];
      } else {
        const legacyIds = new Set([...(existing.legacyIds || []), item.id]);
        existing.legacyIds = [...legacyIds];
        // A supplement may only add reviewed artwork to an otherwise correct
        // live event. This must also replace a prior generated illustration.
        if (item.image && (!existing.image || existing.imageStatus === 'generated-editorial')) {
          const verified = canonicalSupplement(item);
          existing.image = verified.image;
          existing.imageStatus = verified.imageStatus;
          existing.imageProvenance = verified.imageProvenance;
          delete existing.imageFailureReason;
          delete existing.generatedImage;
        }
      }
      continue;
    }
    const supplement = canonicalSupplement(item);
    if (aliasLegacyIds.length) supplement.legacyIds = [...new Set(aliasLegacyIds.filter(Boolean))];
    if (isStillActive(supplement, now)) output.push(supplement);
  }
  const active = output.filter((event) => isStillActive(event, now));
  active.sort((a, b) => String(a.dateValue || '').localeCompare(String(b.dateValue || '')) || String(a.title || '').localeCompare(String(b.title || '')));
  return active;
}

async function run() {
  const events = JSON.parse(await readFile(eventsUrl, 'utf8'));
  const supplements = JSON.parse(await readFile(supplementsUrl, 'utf8'));
  const sources = JSON.parse(await readFile(sourcesUrl, 'utf8'));
  const now = pacificNowValue();
  const merged = mergeEventSupplements(events, supplements, { now });
  const overridden = applyCuratedImageOverrides(merged, sources);
  const activeSupplementCount = supplements.filter((item) =>
    item?.id && item?.title && item?.dateValue && item?.url
    && isStillActive(canonicalSupplement(item), now)
  ).length;
  await writeFile(eventsUrl, `${JSON.stringify(overridden.events, null, 2)}\n`);
  console.log(`Processed ${supplements.length} verified event supplement(s), ${activeSupplementCount} currently active; canonical count ${events.length} -> ${overridden.events.length}`);
  console.log(`Applied ${overridden.applied} curated official image override(s)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await run();
}
