const byId = id => document.getElementById(id);
const ns = 'http://www.w3.org/2000/svg';
const sketches = {
  fugu: 'M4 20C9 4 31 5 37 18L46 13L44 27L37 22C31 35 9 34 4 20ZM6 22C20 26 26 25 35 21M13 16h1m5 2l5 1-4 4M27 10l3-4 1 6M8 21l-5 1M20 14h.5m4-2h.5m4 3h.5m3 3h.5',
  crab: 'M12 17C15 12 33 12 36 17L33 27Q24 32 15 27ZM18 14v-3m12 3v-3M13 18L8 14M35 18l5-4M3 5C1 20 17 17 12 4L8 10ZM45 5C47 20 31 17 36 4L40 10ZM12 20L6 18L2 22M36 20L42 18L46 22M13 23L6 24L4 30M35 23L42 24L44 30M15 27L10 29L9 35M33 27L38 29L39 35M20 20Q24 23 28 20',
  shell: 'M20 31L6 13Q8 7 14 8Q17 3 23 5Q29 2 34 8Q39 7 42 13L28 31ZM14 8L22 29M23 5L24 29M34 8L26 29M18 29L15 34H33L30 29M10 18Q24 9 38 18',
  abalone: 'M5 22C7 11 26 6 36 9S47 26 35 30S2 35 5 22ZM12 23C14 17 27 11 33 14S35 25 25 27S10 28 12 23ZM10 18h.4m4-4h.4m5-2h.4m5-2h.4M18 23Q21 18 28 19',
  eel: 'M41 32Q43 23 30 24C17 27 4 26 4 18C4 7 33 7 38 12L41 16Q37 20 31 17C23 15 11 15 11 18C11 22 26 18 32 19Q47 20 41 32ZM33 13h1M37 16h3M13 11Q5 14 8 21M18 10L16 7L24 9',
  fish: 'M4 20Q17 3 36 17L45 12L43 20L45 28L36 23Q17 37 4 20ZM14 13Q20 20 14 27M11 18h1M19 18L25 21L20 23M23 12L20 7L29 11L31 14M29 17l-2 4M34 18l-2 4M4 20l5 1',
  dish: 'M3 21Q24 30 45 21Q39 33 24 32T3 21ZM5 19Q9 14 15 16Q21 7 28 13Q36 9 39 17L43 19M15 31V35H33V31M10 21l3-2m6 2l5-5m2 5l6-5M34 21l3-3'
};
function illustration(id) {
  const kind = id.startsWith('torafugu-') ? 'fugu' : id.includes('zuwai') ? 'crab'
    : id.includes('hotate') ? 'shell' : id.includes('awabi') ? 'abalone'
    : id.includes('unagi') ? 'eel' : id.includes('salmon') ? 'fish' : 'dish';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 48 40');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', sketches[kind]);
  svg.append(path);
  return svg;
}
function element(tag, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function action(item, mode) {
  const ar = mode === 'ar';
  const link = element('a', ar ? 'ARで置く' : '3D');
  link.href = './' + mode + '.html?item=' + encodeURIComponent(item.id);
  link.className = ar ? 'action primary' : 'action';
  link.setAttribute('aria-label', item.title + (ar ? 'をARで置く' : 'を3Dで見る'));
  return link;
}
function group(title, items) {
  if (!items.length) return;
  const section = element('section');
  const list = element('ul');
  for (const item of items) {
    const row = element('li');
    row.id = item.id;
    const detail = element('div');
    detail.append(element('h3', item.title), element('small', '表示幅 ' + item.widthCm + ' cm'));
    row.append(illustration(item.id), detail, action(item, 'ar'), action(item, 'view'));
    list.append(row);
  }
  section.append(element('h2', title), list);
  byId('items').append(section);
}

try {
  const response = await fetch('./catalog.json');
  if (!response.ok) throw Error();
  const catalog = await response.json();
  if (!catalog.length) throw Error();
  const isFugu = item => item.title.includes('とらふぐ');
  group('とらふぐ', catalog.filter(isFugu));
  group('かに・魚介', catalog.filter(item => !isFugu(item)));
  byId('count').textContent = '全' + catalog.length + '品';
  byId('status').hidden = true;
  const target = byId(location.hash.slice(1));
  if (target?.tagName === 'LI') target.scrollIntoView({block:'center'});
} catch {
  byId('status').textContent = 'お品書きを読み込めませんでした。ページを開き直してください。';
}
