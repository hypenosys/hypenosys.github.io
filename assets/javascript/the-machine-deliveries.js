/* Versioned documentary deliveries, separate from imported issue state. */
(function (root) {
  'use strict';

  function lookup(registry, task) {
    const source = task && task.source;
    if (!source || task.organizationId !== 'the-machine' ||
        source.provider !== 'github-issues' || source.read_only !== true ||
        source.repository !== 'hypenosys/the_machine' ||
        !Number.isSafeInteger(source.issue_number) || source.issue_number < 1 ||
        typeof source.issue_item_key !== 'string' ||
        !/^[A-Z][A-Z0-9-]*-[0-9]+$/.test(source.issue_item_key)) return null;
    const id = source.issue_number + '-' + source.issue_item_key;
    const records = registry && registry.version === 1 && registry.cards;
    if (task.id !== id || !records || !Object.hasOwn(records, id)) return null;
    const entry = records[id];
    if (!entry || typeof entry.commit !== 'string' || !/^[a-f0-9]{40}$/.test(entry.commit) ||
        typeof entry.summary !== 'string' || !entry.summary.trim() ||
        typeof entry.author !== 'string' || !entry.author.trim() ||
        !['ready_for_qa', 'validated'].includes(entry.review)) return null;
    return entry;
  }

  function find(doc, task) {
    const input = doc.getElementById('the-machine-delivery-registry');
    if (!input) return null;
    let registry;
    try { registry = JSON.parse(input.value); } catch { return null; }
    return lookup(registry, task);
  }

  function render(doc, card, task) {
    const delivery = find(doc, task);
    if (!delivery) return;
    const panel = doc.createElement('section');
    panel.className = 'mx-2 mb-2 mt-1 rounded border border-indigo-700 bg-slate-950 p-2 text-xs text-slate-200';
    panel.setAttribute('aria-label', 'Evidencia documental de la entrega');
    panel.setAttribute('data-no-drag', 'true');
    const heading = doc.createElement('p');
    heading.className = 'font-semibold';
    heading.textContent = delivery.review === 'validated' ? 'Entrega validada' : 'Entrega · QA / Manual Test';
    const note = doc.createElement('p');
    note.className = 'mt-1 whitespace-pre-wrap break-words';
    note.textContent = delivery.summary;
    const provenance = doc.createElement('p');
    provenance.append(delivery.author + ' · Commit revisado: ');
    const commit = doc.createElement('a');
    commit.href = 'https://github.com/hypenosys/the_machine/tree/' + delivery.commit;
    commit.className = 'underline';
    commit.textContent = delivery.commit.slice(0, 7);
    commit.addEventListener('click', event => event.stopPropagation());
    provenance.append(commit);
    panel.append(heading, note, provenance);
    card.append(panel);
  }

  root.theMachineDeliveries = Object.freeze({ lookup, find, render });
})(globalThis);
