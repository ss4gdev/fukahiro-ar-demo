const desk = document.getElementById('desk-kind');
const table = document.getElementById('case-table');
const light = document.getElementById('case-light');
const load = document.getElementById('case-load');
const fields = {desk, table, light, load};
const previous = document.getElementById('compare-same-desk');
const locationUrl = new URL(location.href);
const defaults={desk:'ordinary',table:'机B',light:'通常',load:'cold'};
let saved = {};
try { saved = JSON.parse(localStorage.getItem('nabe-startup-settings') || '{}'); } catch {}

for (const [name, field] of Object.entries(fields)) {
    const value = locationUrl.searchParams.get(name) ?? defaults[name] ?? saved?.[name] ?? field.value;
    if (field.tagName !== 'SELECT' || Array.from(field.options).some(option => option.value === value)) {
        field.value = value;
    }
}
function reflect() {
    const updated = new URL(location.href);
    const compare = new URL('./', updated);
    for (const [key, field] of Object.entries(fields)) {
        const value = field.value.trim();
        if (value) {
            updated.searchParams.set(key, value);
            compare.searchParams.set(key, value);
        } else {
            updated.searchParams.delete(key);
        }
    }
    if (updated.href !== location.href) history.replaceState(null, '', updated);
    previous.href = compare.href;
}
for (const field of Object.values(fields)) field.addEventListener('change', reflect);
table.addEventListener('input', reflect);
light.addEventListener('input', reflect);
reflect();
