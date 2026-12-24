const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const mins = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

export function clock(t) {
  const [raw, m] = t.split(':').map(Number);
  const h = raw % 24;
  if (m === 0 && h === 0) return 'midnight';
  if (m === 0 && h === 12) return 'noon';
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}${h >= 12 ? 'pm' : 'am'}`;
}

/** [{ label: 'Monday to Thursday', text: '3pm to midnight' }, ...], Monday first. */
export function grouped(hours) {
  const out = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const text = hours[d] ? `${clock(hours[d][0])} to ${clock(hours[d][1])}` : 'Closed';
    const prev = out[out.length - 1];
    if (prev && prev.text === text) prev.days.push(d);
    else out.push({ text, days: [d] });
  }
  return out.map(({ text, days }) => ({
    text,
    days,
    label: days.length > 1 ? `${DAYS[days[0]]} to ${DAYS[days[days.length - 1]]}` : DAYS[days[0]],
  }));
}

/** Current day and minute in Paducah, whatever the visitor's own clock says. */
export function paducahNow(now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Chicago', weekday: 'long', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
    }).formatToParts(now).map((x) => [x.type, x.value]),
  );
  return { day: DAYS.indexOf(p.weekday), minute: Number(p.hour) * 60 + Number(p.minute) };
}

export function status(hours, now) {
  const { day, minute } = paducahNow(now);
  const last = hours[(day + 6) % 7];
  if (last && minute < mins(last[1]) - 1440) return { open: true, text: `Open until ${clock(last[1])}` };
  const today = hours[day];
  if (today && minute >= mins(today[0]) && minute < mins(today[1]))
    return { open: true, text: `Open until ${clock(today[1])}` };
  if (today && minute < mins(today[0])) return { open: false, text: `Opens at ${clock(today[0])}` };
  for (let i = 1; i < 8; i++) {
    const h = hours[(day + i) % 7];
    if (h) return { open: false, text: `Opens ${i === 1 ? 'tomorrow' : DAYS[(day + i) % 7]} at ${clock(h[0])}` };
  }
  return { open: false, text: 'See hours' };
}
