import clientPromise from './mongodb';
import { money } from './bookingMessage';
import { priceAt } from './bookingPrice';

/**
 * The Services Menu (/service1): the services clients book on the booking
 * page (collection "Product"), with the same prices, grouped by category in
 * the same order (catOrder, then order, as /api/products sorts them). They
 * are edited on the dashboard's Services Menu page, so the menu and the
 * booking page never differ.
 */

/** Categories in the order their first service comes, as the booking page groups them. */
function byCategory(services) {
  const list = [];
  const byName = new Map();
  for (const s of services) {
    const cat = String(s.cat ?? '');
    let c = byName.get(cat);
    if (!c) {
      c = { title: cat, items: [] };
      byName.set(cat, c);
      list.push(c);
    }
    // as the booking page shows it in Lebanon (outside, its note on this page says how much more)
    c.items.push({ title: String(s.title ?? ''), price: money(priceAt(s.price, 1)) });
  }
  return list;
}

/**
 * The menu as the booking page shows it. Server only. `failed` when the
 * database couldn't be read: the page then says so rather than showing no
 * prices without a word.
 */
export async function getServiceMenu() {
  try {
    const services = await (await clientPromise)
      .db('test')
      .collection('Product')
      .find({}, { projection: { title: 1, cat: 1, price: 1 } })
      .sort({ catOrder: 1, order: 1, _id: 1 })
      .toArray();
    return { categories: byCategory(services), failed: false };
  } catch (error) {
    console.error('Services menu read failed:', error?.message || error);
    return { categories: [], failed: true };
  }
}
