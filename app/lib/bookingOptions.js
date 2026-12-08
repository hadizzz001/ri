/**
 * Where and when an appointment can be booked, shared by the booking page and
 * /api/booking (which re-checks every choice).
 *
 *  - Every day is open, 08:00 to midnight: a start time every 30 minutes,
 *    the last one at 23:30. A time stays free until somebody books it.
 *  - The countries are Lebanon, KSA and Kuwait, and the city is picked from
 *    the country's list below (Beirut is tax free, see bookingPrice.js).
 *  - A new appointment has to start more than 30 minutes from now, on the
 *    clock of its country (see bookingClock).
 *  - A time less than 3 hours away ("short notice") can still be booked: the
 *    reservation is saved and the client is asked to contact the salon on
 *    WhatsApp to continue it.
 *  - From the dashboard, each country can be locked (the page then asks the
 *    client to contact the salon) or limited to its own calendar of dates,
 *    and given locked dates & hours: times the team isn't available there,
 *    which the page doesn't offer. Outside Lebanon each city has its own
 *    schedule (`citySchedules`), with its own lock, and the dashboard lets a
 *    date and time be open in one city of a country only.
 *
 * Places are stored by their English names (bookings, emails, pricing rules);
 * the Arabic page shows their Arabic names.
 * Plain data + pure helpers only — safe to import from client and server.
 */

export const OPEN_FROM = 8; // 08:00
export const OPEN_UNTIL = 24; // midnight
export const SLOT_MINUTES = 30;

const pad = (n) => String(n).padStart(2, '0');

/** Start times of a day: ['08:00', '08:30', …, '23:30']. */
export const OPEN_HOURS = Array.from(
  { length: ((OPEN_UNTIL - OPEN_FROM) * 60) / SLOT_MINUTES },
  (_, i) => {
    const minutes = OPEN_FROM * 60 + i * SLOT_MINUTES;
    return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
  }
);

export const LEBANON = 'Lebanon';

/** Lebanon: Beirut, then the cities and main towns of every district. */
const LEBANON_CITIES = [
  ['Beirut', 'بيروت'],
  ['Adma', 'أدما'],
  ['Ajaltoun', 'عجلتون'],
  ['Aley', 'عاليه'],
  ['Amchit', 'عمشيت'],
  ['Amioun', 'أميون'],
  ['Anfeh', 'أنفه'],
  ['Anjar', 'عنجر'],
  ['Antelias', 'أنطلياس'],
  ['Aramoun', 'عرمون'],
  ['Arsal', 'عرسال'],
  ['Baabda', 'بعبدا'],
  ['Baakleen', 'بعقلين'],
  ['Baalbek', 'بعلبك'],
  ['Bar Elias', 'برالياس'],
  ['Barja', 'برجا'],
  ['Batroun', 'البترون'],
  ['Bchamoun', 'بشامون'],
  ['Bcharre', 'بشري'],
  ['Bebnine', 'ببنين'],
  ['Beit Mery', 'بيت مري'],
  ['Beiteddine', 'بيت الدين'],
  ['Bhamdoun', 'بحمدون'],
  ['Bikfaya', 'بكفيا'],
  ['Bint Jbeil', 'بنت جبيل'],
  ['Bourj el Barajneh', 'برج البراجنة'],
  ['Bourj Hammoud', 'برج حمود'],
  ['Broummana', 'برمانا'],
  ['Byblos (Jbeil)', 'جبيل'],
  ['Chebaa', 'شبعا'],
  ['Chekka', 'شكا'],
  ['Chhim', 'شحيم'],
  ['Chiyah', 'الشياح'],
  ['Chmestar', 'شمسطار'],
  ['Choueifat', 'الشويفات'],
  ['Chtaura', 'شتورة'],
  ['Damour', 'الدامور'],
  ['Dbayeh', 'ضبية'],
  ['Deir el Ahmar', 'دير الأحمر'],
  ['Deir el Qamar', 'دير القمر'],
  ['Dekwaneh', 'الدكوانة'],
  ['Dhour el Choueir', 'ضهور الشوير'],
  ['Douma', 'دوما'],
  ['Ehden', 'إهدن'],
  ['El Mina', 'الميناء'],
  ['Fanar', 'الفنار'],
  ['Faraya', 'فاريا'],
  ['Furn el Chebbak', 'فرن الشباك'],
  ['Ghazieh', 'الغازية'],
  ['Ghazir', 'غزير'],
  ['Ghobeiry', 'الغبيري'],
  ['Hadath', 'الحدث'],
  ['Halba', 'حلبا'],
  ['Hammana', 'حمانا'],
  ['Haret Hreik', 'حارة حريك'],
  ['Harissa', 'حريصا'],
  ['Hasbaya', 'حاصبيا'],
  ['Hasroun', 'حصرون'],
  ['Hazmieh', 'الحازمية'],
  ['Hermel', 'الهرمل'],
  ['Jal el Dib', 'جل الديب'],
  ['Jdeideh', 'الجديدة'],
  ['Jezzine', 'جزين'],
  ['Jiyeh', 'الجية'],
  ['Joub Jannine', 'جب جنين'],
  ['Jounieh', 'جونية'],
  ['Kahaleh', 'الكحالة'],
  ['Kfar Roummane', 'كفررمان'],
  ['Kfardebian', 'كفرذبيان'],
  ['Kfarshima', 'كفرشيما'],
  ['Khiam', 'الخيام'],
  ['Kousba', 'كوسبا'],
  ['Machghara', 'مشغرة'],
  ['Maghdoucheh', 'مغدوشة'],
  ['Majdal Anjar', 'مجدل عنجر'],
  ['Mansourieh', 'المنصورية'],
  ['Marjayoun', 'مرجعيون'],
  ['Minieh', 'المنية'],
  ['Moukhtara', 'المختارة'],
  ['Naameh', 'الناعمة'],
  ['Nabatieh', 'النبطية'],
  ['Naqoura', 'الناقورة'],
  ['Qab Elias', 'قب الياس'],
  ['Qana', 'قانا'],
  ['Qaraoun', 'القرعون'],
  ['Qartaba', 'قرطبا'],
  ['Qobayat', 'القبيات'],
  ['Rabieh', 'الرابية'],
  ['Ras Baalbek', 'رأس بعلبك'],
  ['Rashaya', 'راشيا'],
  ['Rayak', 'رياق'],
  ['Saadnayel', 'سعدنايل'],
  ['Saghbine', 'صغبين'],
  ['Sarafand', 'الصرفند'],
  ['Sidon (Saida)', 'صيدا'],
  ['Sin el Fil', 'سن الفيل'],
  ['Sir el Danniyeh', 'سير الضنية'],
  ['Sofar', 'صوفر'],
  ['Tabarja', 'طبرجا'],
  ['Tannourine', 'تنورين'],
  ['Tebnine', 'تبنين'],
  ['Tripoli', 'طرابلس'],
  ['Tyre (Sour)', 'صور'],
  ['Zahle', 'زحلة'],
  ['Zalka', 'الزلقا'],
  ['Zgharta', 'زغرتا'],
  ['Zouk Mikael', 'ذوق مكايل'],
  ['Zouk Mosbeh', 'ذوق مصبح'],
];

/**
 * The default appointment countries and their cities, capital first:
 * [English, Arabic]. The dashboard's Booking Schedule page can change them
 * (stored in BookingSettings, see normalizeSettings below).
 */
export const COUNTRIES = [
  { name: LEBANON, ar: 'لبنان', timeZone: 'Asia/Beirut', cities: LEBANON_CITIES },
  { name: 'KSA', ar: 'السعودية', timeZone: 'Asia/Riyadh', cities: [['Riyadh', 'الرياض'], ['Jeddah', 'جدة']] },
  { name: 'Kuwait', ar: 'الكويت', timeZone: 'Asia/Kuwait', cities: [['Kuwait City', 'مدينة الكويت']] },
];

/** A country's [English, Arabic] cities ([] for a country that can't be booked). */
export const citiesOf = (country, countries = COUNTRIES) =>
  countries.find((c) => c.name === country)?.cities ?? [];

export const isCity = (country, city, countries = COUNTRIES) =>
  citiesOf(country, countries).some(([en]) => en === city);

/* ------------------------------------------------ managed schedule */

/** Weekly hours, Sunday first (JS getDay()): every day 08:00 – midnight by default. */
export const DEFAULT_WEEKLY = Array.from({ length: 7 }, () => ({ open: true, from: '08:00', until: '24:00' }));

const isTime = (v) => typeof v === 'string' && /^(([01]\d|2[0-3]):[0-5]\d|24:00)$/.test(v);
const isIso = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** A country's own calendar: [{ date, from, until }], one entry per date, oldest first. */
const normalizeDates = (list) => {
  const byDate = new Map();
  (Array.isArray(list) ? list : [])
    .filter((d) => isIso(d?.date))
    .forEach((d) =>
      byDate.set(d.date, {
        date: d.date,
        from: isTime(d.from) ? d.from : '08:00',
        until: isTime(d.until) ? d.until : '24:00',
      })
    );
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
};

/** A place's locked dates & hours: [{ date, from, until }], a missing time = the whole day. */
const normalizeUnavailable = (list) => {
  const byKey = new Map();
  (Array.isArray(list) ? list : [])
    .filter((t) => isIso(t?.date))
    .forEach((t) => {
      const lock = {
        date: t.date,
        from: isTime(t.from) ? t.from : '00:00',
        until: isTime(t.until) ? t.until : '24:00',
      };
      byKey.set(`${lock.date} ${lock.from} ${lock.until}`, lock);
    });
  return [...byKey.values()].sort((a, b) => a.date.localeCompare(b.date) || a.from.localeCompare(b.from));
};

/** The same city name, whatever the spaces and letter case. */
export const sameCity = (a, b) =>
  String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

/**
 * Each city's own schedule, in the order of the cities: a country other than
 * Lebanon saved from a dashboard that gives cities their own. null = the
 * country's schedule applies to all its cities (Lebanon, or saved before).
 * A city missing from the list (added since) has no dates yet.
 */
const normalizeCitySchedules = (list, name, cities) => {
  if (name === LEBANON || !Array.isArray(list)) return null;
  return cities.map(([city]) => {
    const own = list.find((x) => typeof x?.city === 'string' && sameCity(x.city, city));
    return own
      ? {
          city,
          locked: own.locked === true,
          mode: own.mode === 'weekly' ? 'weekly' : 'dates',
          dates: normalizeDates(own.dates),
          unavailable: normalizeUnavailable(own.unavailable),
        }
      : { city, locked: false, mode: 'dates', dates: [], unavailable: [] };
  });
};

/**
 * The schedule saved from the dashboard (BookingSettings document), with the
 * defaults for anything missing: { countries, weekly, overrides }.
 * A schedule (each country's, and each city's in `citySchedules`) has:
 *  - locked:      online booking is paused there (the page shows the salon's contact)
 *  - mode:        'weekly' = the weekly hours and specific dates below,
 *                 'dates'  = only the dates of its own calendar (`dates`)
 *  - unavailable: its locked dates & hours, [{ date, from, until }] (all day =
 *                 00:00 to 24:00): never offered, in either mode
 * A country with `citySchedules` (outside Lebanon) uses each city's own,
 * while its own `locked` still pauses the whole country.
 * Same rules as dash/app/utils/bookingSchedule.ts.
 */
export function normalizeSettings(raw) {
  const countries = (Array.isArray(raw?.countries) ? raw.countries : [])
    .map((c) => {
      const name = String(c?.name || '').trim();
      const cities = (Array.isArray(c?.cities) ? c.cities : [])
        .map((x) => (Array.isArray(x) ? [String(x[0] || '').trim(), String(x[1] || '').trim()] : [String(x || '').trim(), '']))
        .filter((x) => x[0]);
      return {
        name,
        ar: String(c?.ar || '').trim(),
        timeZone: String(c?.timeZone || 'Asia/Beirut'),
        cities,
        locked: c?.locked === true,
        mode: c?.mode === 'dates' ? 'dates' : 'weekly',
        dates: normalizeDates(c?.dates),
        unavailable: normalizeUnavailable(c?.unavailable),
        citySchedules: normalizeCitySchedules(c?.citySchedules, name, cities),
      };
    })
    .filter((c) => c.name && c.cities.length);
  const weekly = DEFAULT_WEEKLY.map((def, i) => {
    const w = Array.isArray(raw?.weekly) ? raw.weekly[i] : null;
    if (!w) return { ...def };
    return { open: w.open !== false, from: isTime(w.from) ? w.from : def.from, until: isTime(w.until) ? w.until : def.until };
  });
  const overrides = (Array.isArray(raw?.overrides) ? raw.overrides : [])
    .filter((o) => isIso(o?.date))
    .map((o) => ({
      date: o.date,
      closed: !!o.closed,
      from: isTime(o.from) ? o.from : '08:00',
      until: isTime(o.until) ? o.until : '24:00',
    }));
  return {
    countries: countries.length
      ? countries
      : COUNTRIES.map((c) => ({ ...c, locked: false, mode: 'weekly', dates: [], unavailable: [], citySchedules: null })),
    weekly,
    overrides,
  };
}

export const DEFAULT_SETTINGS = normalizeSettings(null);

const toMin = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

/** Start times between two "HH:MM" (until excluded), every 30 minutes. */
export function slotsBetween(from, until) {
  const out = [];
  for (let m = toMin(from); m + SLOT_MINUTES <= toMin(until); m += SLOT_MINUTES)
    out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  return out;
}

/** The appointment country called `name` in the settings (null when unknown). */
export const countryOf = (settings, name) =>
  (settings || DEFAULT_SETTINGS).countries.find((c) => c.name === name) || null;

/** Does the 30-minute start time `hour` fall in one of these locked hours? */
const isLockedAt = (locks, hour) =>
  locks.some((t) => toMin(hour) < toMin(t.until) && toMin(hour) + SLOT_MINUTES > toMin(t.from));

/** Start times of a date before a schedule's locked hours: its own calendar, else the specific date or weekday. */
const openHours = (s, iso, p) => {
  if (p?.mode === 'dates') {
    const own = p.dates.find((x) => x.date === iso);
    return own ? slotsBetween(own.from, own.until) : [];
  }
  const o = s.overrides.find((x) => x.date === iso);
  if (o) return o.closed ? [] : slotsBetween(o.from, o.until);
  const [y, m, d] = iso.split('-').map(Number);
  const day = s.weekly[new Date(y, m - 1, d).getDay()];
  return day?.open ? slotsBetween(day.from, day.until) : [];
};

/** The open start times of a date under one schedule (a country's or a city's): none when it is locked. */
const placeHours = (s, iso, p) => {
  if (p.locked) return [];
  const open = openHours(s, iso, p);
  const locks = p.unavailable.filter((t) => t.date === iso);
  return locks.length ? open.filter((h) => !isLockedAt(locks, h)) : open;
};

/** Does this appointment country give each city its own schedule (the city is then checked too)? */
export const hasCitySchedules = (settings, country) => !!countryOf(settings, country)?.citySchedules;

/**
 * Is online booking paused at a place: its country is locked or, where cities
 * have their own schedules, the city is (without a city: all of them are).
 */
export function isLockedPlace(settings, country, city) {
  const c = countryOf(settings, country);
  if (!c) return false;
  if (c.locked) return true;
  if (!c.citySchedules) return false;
  if (!city) return c.citySchedules.length > 0 && c.citySchedules.every((x) => x.locked);
  return !!c.citySchedules.find((x) => sameCity(x.city, city))?.locked;
}

/**
 * The open start times of a date ("YYYY-MM-DD") in an appointment country
 * (and city, where cities have their own schedules):
 *  - a locked country or city: none;
 *  - a schedule with its own calendar: that date's hours, nothing on other days;
 *  - otherwise a specific date first, else its weekday;
 * minus its locked dates & hours (a day locked all day has none). Without a
 * city, a country whose cities have their own schedules is open whenever one
 * of them is.
 */
export function hoursFor(settings, iso, country, city) {
  const s = settings || DEFAULT_SETTINGS;
  const c = country ? countryOf(s, country) : null;
  if (!c) return openHours(s, iso, null);
  if (c.locked) return [];
  if (!c.citySchedules) return placeHours(s, iso, c);
  const places = city ? c.citySchedules.filter((x) => sameCity(x.city, city)) : c.citySchedules;
  return [...new Set(places.flatMap((p) => placeHours(s, iso, p)))].sort();
}

/** The time zone of an appointment country (Beirut when unknown). */
export const timeZoneOf = (country, countries = COUNTRIES) =>
  countries.find((c) => c.name === country)?.timeZone || 'Asia/Beirut';

// One per time zone: they are slow to build and the booking page reads them on every render
const zoneFormats = new Map();

/** What the clocks of a time zone show at a moment: { year, month, day, hour, minute }. */
const zoneParts = (ms, timeZone) => {
  if (!zoneFormats.has(timeZone)) {
    zoneFormats.set(
      timeZone,
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    );
  }
  return Object.fromEntries(
    zoneFormats.get(timeZone).formatToParts(new Date(ms)).map((x) => [x.type, x.value])
  );
};

/** The moment (ms since epoch) of "YYYY-MM-DD" "HH:mm" in a time zone. */
export function appointmentTime(date, hour, timeZone = 'Asia/Beirut') {
  const [y, mo, d] = date.split('-').map(Number);
  const [h, mi] = hour.split(':').map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const offsetAt = (ms) => {
    const p = zoneParts(ms, timeZone);
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - ms;
  };
  const first = guess - offsetAt(guess);
  return guess - offsetAt(first);
}

const BLOCKED_MS = 30 * 60 * 1000;
const SHORT_NOTICE_MS = 3 * 60 * 60 * 1000;

const clockAt = (ms, timeZone) => {
  const p = zoneParts(ms, timeZone);
  return { date: `${p.year}-${p.month}-${p.day}`, hour: `${p.hour}:${p.minute}` };
};

/**
 * The clock of an appointment country, as { date: "YYYY-MM-DD", hour: "HH:mm" }:
 *  - now:         what it shows right now;
 *  - cutoff:      what it will show in 30 minutes. A new appointment has to start after this;
 *  - shortNotice: what it will show in 3 hours. One starting by then continues on WhatsApp.
 */
export const bookingClock = (timeZone, now = Date.now()) => ({
  now: clockAt(now, timeZone),
  cutoff: clockAt(now + BLOCKED_MS, timeZone),
  shortNotice: clockAt(now + SHORT_NOTICE_MS, timeZone),
});

/** Does "YYYY-MM-DD" "HH:mm" start at or before this reading of the clock? */
export const startsBy = (date, hour, clock) =>
  date < clock.date || (date === clock.date && hour <= clock.hour);

/**
 * Key of a booked time. Each date + time can be booked once in total (any
 * country or city): as soon as it is booked it disappears for every client.
 * country / city are kept in the signature for the existing callers.
 */
// eslint-disable-next-line no-unused-vars
export const slotKey = (country, city, date, hour) => [date, hour].join('|');
