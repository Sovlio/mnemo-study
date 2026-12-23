const $ = (id) => document.getElementById(id);
const DAY = 86400000;
const parse = (s) => Date.UTC(...s.split('-').map((n, i) => n - (i === 1 ? 1 : 0)));
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const show = (t) => new Date(t).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
let courses = [];
try { courses = JSON.parse(localStorage.getItem('review-planner')) || []; } catch {}

const dates = (c) => [0, ...c.steps].map((n) => ({ n, t: parse(c.j0) + n * DAY }));

function draw() {
  try { localStorage.setItem('review-planner', JSON.stringify(courses)); } catch {}
  $('act').hidden = !courses.length;
  $('tab').replaceChildren();
  if (!courses.length) return;
  const steps = [...new Set(courses.flatMap((c) => [0, ...c.steps]))].sort((a, b) => a - b);
  const table = document.createElement('table');
  const cell = (row, tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; row.append(e); return e; };
  const head = table.createTHead().insertRow();
  ['Topic', ...steps.map((n) => 'Day ' + n), ''].forEach((h) => cell(head, 'th', h));
  const body = table.createTBody();
  courses.forEach((c, i) => {
    const row = body.insertRow();
    cell(row, 'td', c.name);
    for (const n of steps) {
      const d = dates(c).find((x) => x.n === n);
      const late = d && c.exam && d.t >= parse(c.exam);
      cell(row, 'td', d ? (late ? 'after the exam' : show(d.t)) : '', late ? 'apres' : '');
    }
    const b = document.createElement('button');
    b.className = 'btn'; b.style.cssText = 'padding:5px 12px;font-size:15px'; b.textContent = 'Remove';
    b.setAttribute('aria-label', 'Remove ' + c.name);
    b.onclick = () => { courses.splice(i, 1); draw(); };
    cell(row, 'td', '').append(b);
  });
  $('tab').append(table);
}

$('f').onsubmit = (e) => {
  e.preventDefault();
  const steps = [...new Set($('rap').value.split(/[^0-9]+/).filter(Boolean).map(Number))].filter((n) => n > 0 && n <= 365).sort((a, b) => a - b);
  if (!steps.length) return void ($('msg').textContent = 'Write at least one review, for example: 1, 3, 7.');
  if ($('exam').value && parse($('exam').value) <= parse($('j0').value)) return void ($('msg').textContent = 'The exam must be after the first study date.');
  courses.push({ name: $('nom').value.trim(), j0: $('j0').value, exam: $('exam').value, steps });
  $('msg').textContent = '';
  $('nom').value = '';
  $('nom').focus();
  draw();
};

const esc = (s) => s.replace(/[\\;,]/g, '\\$&');
function ics() {
  const flat = (t) => iso(t).replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const events = courses.flatMap((c, i) => dates(c).filter((d) => !c.exam || d.t < parse(c.exam)).map((d) =>
    ['BEGIN:VEVENT', `UID:${stamp}-${i}-${d.n}@review-planner`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${flat(d.t)}`, `DTEND;VALUE=DATE:${flat(d.t + DAY)}`, `SUMMARY:Review day ${d.n}: ${esc(c.name)}`, 'END:VEVENT'].join('\r\n')));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mnemo//Review planner//EN', ...events, 'END:VCALENDAR', ''].join('\r\n');
}
$('ics').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics()], { type: 'text/calendar' }));
  a.download = 'review-schedule.ics';
  a.click();
  $('msg').textContent = 'Open the downloaded file, or import it in the Google Calendar settings.';
};
$('print').onclick = () => print();
$('vider').onclick = () => { if (confirm('Clear the whole schedule?')) { courses = []; draw(); } };
const now = new Date();
$('j0').value = iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
draw();
