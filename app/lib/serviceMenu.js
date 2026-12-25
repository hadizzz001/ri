import clientPromise from './mongodb';

/**
 * The Services Menu (/service1): categories of services with their prices,
 * edited on the dashboard (Services Menu) and kept in one ServiceMenu
 * document (_id "menu"). Prices are text, shown exactly as typed there.
 *
 * DEFAULT_SERVICE_MENU is the menu as it was hardcoded on this page. The
 * dashboard saves the same list (dash/app/utils/serviceMenu.ts) the first
 * time its page opens; until then the website shows this copy.
 */

const rows = (list) => list.map(([title, price]) => ({ title, price }));

export const DEFAULT_SERVICE_MENU = [
  {
    title: 'Hair',
    items: rows([
      ['Hair Wash', '10$'],
      ['Blow Dry', '25$'],
      ['Blow Dry With (EX)', '35$'],
    ]),
  },
  {
    title: 'Hair Cuts Service',
    items: rows([
      ['Hair Cut', '50$'],
      ['Fringe Cut', '25$'],
      ['Kid’s Cut', '35$'],
      ['Hair Trim', '35$'],
    ]),
  },
  {
    title: 'Hair Normal',
    items: rows([
      ['Simple Hairstyle', '35$'],
      ['Wave Hair', '35$'],
      ['Wave – Long', '45$'],
    ]),
  },
  {
    title: 'Hair Coloring Service',
    items: rows([
      ['Igora Roots', '60$'],
      ['Inoa Roots', '70$'],
      ['Igora Full Color', '70$'],
      ['Igora Full Color – Long', '80$'],
      ['Inoa Full Color – Long', '90$'],
      ['Face Framing', '100$'],
      ['Toner / Rinsage – Short', '35$'],
      ['Toner / Rinsage – Long', '50$'],
      ['Scalp Bleach', '100$'],
      ['Color Project – Short', '250$'],
      ['Color Project – Long', '400$'],
      ['Balayage with Toner', '120$ – 170$'],
    ]),
  },
  {
    title: '(Healthy) Hair Treatments',
    items: rows([
      ['RAFI DAHAM Collagen', '100$ – 160$'],
      ['Caviar Treatment', '25$ – 50$'],
      ['GTOX Treatment', 'From 170$-220$'],
      ['CRESTAL Treatment – Short', '150$'],
      ['CRESTAL Treatment – Long', '220$'],
      ['EXTE BB Cream – Short', '35$'],
      ['EXTE BB Cream – Long', '45$'],
      ['BLOWOUT Treatment – Short', '200$'],
      ['BLOWOUT Treatment – Long', '300$'],
    ]),
  },
  {
    title: 'Hair Styles',
    items: rows([
      ['Curly Hair Style', '45$'],
      ['Wedding Up Do / Hairstyle', '70$'],
      ['Half Up', '50$'],
      ['Ponytail', '50$'],
      ['Wet Look Style', '35$'],
      ['Retro Classic Style', '90$'],
      ['Bride`s Hair (In Salon)', '600$'],
      ['Bride`s Hair (Outside)', '1300$'],
      ['ENGAGEMENT Hair (In Salon)', '300$'],
      ['ENGAGEMENT Hair (Outside)', '700$'],
    ]),
  },
  {
    title: 'HAIR EXTENSION',
    items: rows([
      ['Micro Extension', '1.5$- 3$ (1 pc.)'],
      ['Tape Extension (Planted)', '320$'],
      ['Tape Extension (Normal)', '250$'],
      ['Front Wigs Full lase', '800$. 1300$'],
      ['bangs half haed', '350$ 500$'],
    ]),
  },
];

const text = (v) => (typeof v === 'string' ? v.trim() : '');

/** The categories to show: each with a name and at least one named service. */
function shown(categories) {
  return (Array.isArray(categories) ? categories : [])
    .map((c) => ({
      title: text(c?.title),
      items: (Array.isArray(c?.items) ? c.items : [])
        .map((i) => ({ title: text(i?.title), price: text(i?.price) }))
        .filter((i) => i.title),
    }))
    .filter((c) => c.title && c.items.length);
}

/**
 * The menu saved from the dashboard (or the starting one, until it is first
 * saved there). Server only. `failed` when the database couldn't be read:
 * the page then says so instead of showing prices that may be out of date.
 */
export async function getServiceMenu() {
  try {
    const doc = await (await clientPromise).db('test').collection('ServiceMenu').findOne({ _id: 'menu' });
    return { categories: shown(doc ? doc.categories : DEFAULT_SERVICE_MENU), failed: false };
  } catch (error) {
    console.error('Services menu read failed:', error?.message || error);
    return { categories: [], failed: true };
  }
}
