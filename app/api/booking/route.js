import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import clientPromise from '../../lib/mongodb';
import { getCurrentUser } from '../../lib/auth';
import { sendClientConfirmation } from '../../lib/appointmentEmails';
import {
  DEFAULT_PAYMENT_METHOD,
  SERVICE_TYPES,
  bookingTotals,
  isPaymentMethod,
  locationFactor,
  outsideFactorOf,
  priceAt,
} from '../../lib/bookingPrice';
import { bookingClock, hoursFor, isCity, isLockedPlace, startsBy, timeZoneOf } from '../../lib/bookingOptions';
import { getBookingSettings } from '../../lib/bookingSettings';
import { internationalPhone, splitPhone } from '../../lib/phoneNumbers';
import { scheduleHourReminder } from '../../lib/hourReminders';
import { GUEST_COOKIE, guestCookieOptions, guestSession, notifyBooking } from '../../lib/notifications';

export const dynamic = 'force-dynamic';

/** First booking step: does the client want a hijab-wearing team member? */
const STAFF_OPTIONS = ['hijab', 'rafi', 'regular'];
/** Booked with the salon on WhatsApp only: the booking page sends these clients there. */
const WHATSAPP_ONLY_STAFF = ['hijab'];

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || ''));

const makeReference = () =>
  'RD-' + Math.random().toString(36).slice(2, 8).toUpperCase();

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      name,
      phone: sentPhone,
      email,
      notes = '',
      date,
      hour,
      serviceType,
      cart = [],
      lang = 'en',
      staff,
      paymentMethod: sentPaymentMethod,
    } = body;
    const country = String(body.country || '').trim();
    const city = String(body.city || '').trim();
    const clientCountry = String(body.clientCountry || '').trim();
    let phone = String(sentPhone || '').trim();

    if (!name || !phone || !isEmail(email) || !country || !city || !date || !hour) {
      return NextResponse.json({ error: 'Missing or invalid fields' }, { status: 400 });
    }
    // The phone comes as +961 71 123 456 with the country picked beside it,
    // and is checked again (lib/phoneNumbers.js) and saved in that form. A
    // page opened before the code picker existed sends no country: its
    // number is kept as typed.
    if (body.phoneCountry !== undefined) {
      const { iso, national } = splitPhone(phone, String(body.phoneCountry || ''));
      phone = internationalPhone(iso, national);
      if (!phone) {
        return NextResponse.json({ error: 'Please enter a valid phone number', code: 'phone' }, { status: 400 });
      }
    }
    if (WHATSAPP_ONLY_STAFF.includes(staff)) {
      return NextResponse.json(
        {
          error: 'Bookings with a hijab-wearing team member are made on WhatsApp. Please contact us to continue.',
          code: 'whatsapp-only',
        },
        { status: 409 }
      );
    }
    // Country names come from the browser's own list, so only the shape is checked
    if (!clientCountry || clientCountry.length > 80) {
      return NextResponse.json({ error: 'Please choose the country you are from' }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db('test');

    // The countries, days and hours are managed from the dashboard
    const settings = await getBookingSettings(db);
    if (!isCity(country, city, settings.countries)) {
      return NextResponse.json({ error: 'Please choose your country and city' }, { status: 400 });
    }
    // Locked from the dashboard (the country, or the city where cities have
    // their own schedules): the booking page asks the client to call instead
    if (isLockedPlace(settings, country, city)) {
      return NextResponse.json(
        { error: 'Online booking in this country is not available right now. Please contact us.', code: 'locked' },
        { status: 409 }
      );
    }
    if (!isDate(date) || !hoursFor(settings, date, country, city).includes(hour)) {
      return NextResponse.json({ error: 'Please choose another date and time' }, { status: 400 });
    }
    // Past times and the next 30 minutes can't be booked, on the clock of the
    // appointment's country. Up to 3 hours away the reservation is saved, but
    // isn't confirmed until the client has continued it on WhatsApp.
    const clock = bookingClock(timeZoneOf(country, settings.countries));
    if (startsBy(date, hour, clock.cutoff)) {
      return NextResponse.json(
        { error: 'This time is less than 30 minutes away. Please choose a later time or contact us on WhatsApp.', code: 'too-soon' },
        { status: 409 }
      );
    }
    const shortNotice = startsBy(date, hour, clock.shortNotice);
    if (!STAFF_OPTIONS.includes(staff)) {
      return NextResponse.json({ error: 'Please choose your preference (Hijab, Rafi or General)' }, { status: 400 });
    }
    if (!SERVICE_TYPES.includes(serviceType)) {
      return NextResponse.json({ error: 'Please choose salon or home service' }, { status: 400 });
    }
    // Its fee is part of the price. None sent (a page opened before the field
    // existed) is cash, the page's own default; anything else must be known.
    const paymentMethod = sentPaymentMethod || DEFAULT_PAYMENT_METHOD;
    if (!isPaymentMethod(paymentMethod)) {
      return NextResponse.json(
        { error: 'Please reload the page and choose a payment method.', code: 'payment-method' },
        { status: 400 }
      );
    }
    if (!Array.isArray(cart) || cart.length === 0) {
      return NextResponse.json({ error: 'No services selected' }, { status: 400 });
    }

    // ---- Re-price server side from the DB so prices can never be tampered with.
    // Seeded services have readable string ids, services added from the
    // dashboard have ObjectIds, so each id is looked up in both forms.
    const ids = cart.map((c) => String(c.id));
    const services = await db
      .collection('Product')
      .find({
        _id: { $in: [...ids, ...ids.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id))] },
      })
      .toArray();

    // Prices (tax percentage and the outside-Lebanon multiplier) are set from
    // the dashboard: one Tax document, absent = no tax and ×4
    const taxDoc = await db.collection('Tax').findOne({});
    const outsideFactor = outsideFactorOf(taxDoc?.outsideFactor);
    const priceFactor = locationFactor(country, outsideFactor);

    const lineItems = cart
      .map((c) => {
        const svc = services.find((s) => String(s._id) === String(c.id));
        if (!svc) return null;
        const qty = Math.max(1, Number(c.qty) || 1);
        return {
          id: String(svc._id),
          title: svc.title,
          cat: svc.cat,
          duration: svc.duration || null,
          price: priceAt(svc.price, priceFactor),
          qty,
        };
      })
      .filter(Boolean);

    if (lineItems.length === 0) {
      return NextResponse.json({ error: 'Selected services not found' }, { status: 400 });
    }

    // Beirut is tax free, the payment method adds its fee and only bookings
    // abroad take a deposit
    const { subtotal, homeFee, taxPercent, tax, paymentFeePercent, paymentFee, total, deposit } = bookingTotals(
      lineItems,
      { country, city, serviceType, taxPercent: taxDoc?.percent, paymentMethod }
    );
    const reference = makeReference();

    // ---- Make sure the slot is still free (the city in any letter case), and take it
    const taken = await db.collection('Booking').findOne(
      { date, hour, status: { $ne: 'cancelled' } },
      { collation: { locale: 'en', strength: 2 } }
    );
    if (taken) {
      return NextResponse.json(
        { error: 'This time slot has just been taken. Please pick another one.', code: 'taken' },
        { status: 409 }
      );
    }

    // A signed-in client sees the booking (and can cancel it) under My account;
    // a guest's browser is remembered, so their bell can show its notifications
    const user = await getCurrentUser().catch(() => null);
    const guest = user ? null : guestSession();

    const booking = {
      reference,
      name,
      phone,
      email,
      notes,
      country,
      city,
      clientCountry, // where the client is from (any country)
      date, // YYYY-MM-DD
      hour, // HH:mm
      lang: ['ar', 'fr'].includes(lang) ? lang : 'en',
      staff, // 'rafi' | 'regular' ('hijab' is booked on WhatsApp) — the team column on the dashboard
      serviceType, // 'salon' | 'home'
      paymentMethod, // 'whish' | 'card' (Visa / Mastercard) | 'bank' | 'cash'
      cart: lineItems,
      outsideFactor, // the outside-Lebanon multiplier in force (named in the price note)
      subtotal,
      homeFee,
      taxPercent,
      tax,
      paymentFeePercent,
      paymentFee,
      total,
      deposit,
      // The time is taken right away, and booked = confirmed unless it's short notice
      status: shortNotice ? 'pending' : 'confirmed',
      shortNotice,
      remindersSent: [], // e.g. [2, 1]
      ...(user ? { userId: user._id } : { guestKey: guest.hash }),
      createdAt: new Date(),
    };

    const result = await db.collection('Booking').insertOne(booking);

    // Resend delivers the "in 1 hour" reminder to the client and the salon
    await scheduleHourReminder(db, { ...booking, _id: result.insertedId }, settings).catch((e) =>
      console.error('Scheduling the 1-hour reminder failed:', e?.message || e)
    );

    // Keep the legacy `Order` collection in sync (amounts as strings, as the
    // dashboard's Prisma `Order` model reads them)
    const order = await db.collection('Order').insertOne({
      ...booking,
      subtotal: String(subtotal),
      homeFee: String(homeFee),
      taxPercent: String(taxPercent),
      tax: String(tax),
      paymentFeePercent: String(paymentFeePercent),
      paymentFee: String(paymentFee),
      total: String(total),
      bookingId: result.insertedId,
    });

    await notifyBooking(db, shortNotice ? 'booking.short_notice' : 'booking.created', booking, {
      orderId: order.insertedId,
    });

    // ---- Email (never block the booking if the provider fails).
    // Only the client gets an email; the salon receives the booking
    // details on WhatsApp, which the booking page opens as soon as this
    // answers (app/appointment/page.jsx).
    const emailResults = { client: false };
    try {
      await sendClientConfirmation(booking);
      emailResults.client = true;
    } catch (e) {
      console.error('Client confirmation email failed:', e?.message || e);
    }

    const response = NextResponse.json({
      success: true,
      reference,
      shortNotice,
      insertedId: result.insertedId,
      phone, // as saved: +961 71 123 456
      city,
      serviceType,
      subtotal,
      homeFee,
      taxPercent,
      tax,
      paymentMethod,
      paymentFeePercent,
      paymentFee,
      total,
      deposit,
      outsideFactor,
      cart: lineItems,
      emailResults,
    });
    if (guest) response.cookies.set(GUEST_COOKIE, guest.key, guestCookieOptions());
    return response;
  } catch (error) {
    console.error('Booking error:', error);
    return NextResponse.json({ error: 'Failed to create booking' }, { status: 500 });
  }
}
