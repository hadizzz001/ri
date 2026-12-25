import OutsideIncrease from './OutsideIncrease';
import { getServiceMenu } from '../lib/serviceMenu';

// Read on every request, so a change saved on the dashboard (Services Menu) shows at once
export const dynamic = 'force-dynamic';

export default async function CustomTable() {
  const { categories, failed } = await getServiceMenu();

  return (
    <div className="container">

      <h1 className="uppercase myparhal1 text-left mb-6">
        <b className="myBold">Rafi Daham</b> Services Menu
      </h1>
      <hr className="custom-hr1" />

      {failed && (
        <p className="py-3 px-2 myparhal">
          The menu could not be loaded right now. Please refresh the page in a moment.
        </p>
      )}

      {/* Wrapper: 1 table per row on mobile, 2 on large screens */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* One table per category, with its services and prices, as set on the dashboard */}
        {categories.map((category, i) => (
          <div key={i} className="border-y border-[#333]">
            <div className="uppercase text-left py-3 border-b border-[#333] myparhal1">
              {category.title}
            </div>
            <hr className="custom-hr1" />
            {category.items.map((item, idx) => (
              <div key={idx}>
                <div className="grid grid-cols-1 sm:grid-cols-2">
                  <div className="py-3 px-2 myBold1">{item.title}</div>
                  <div className="py-3 px-2 myparhal">{item.price}</div>
                </div>
                <hr className="custom-hr1" />
              </div>
            ))}
          </div>
        ))}

      </div>

      {/* 🌟 Important Note */}
      <div className="py-3 px-2 myBold1">
        🌟 Important Note About Prices & Services 
        <p className="py-3 px-2 myparhal">
          All prices listed above are applicable for services provided within our luxury salon.
        </p>
        <ul className="list-disc ml-5 py-3 px-2 myparhal">
          <li>Services provided outside the salon within Lebanon will incur a 100% increase.</li>
          <OutsideIncrease />
        </ul>
        <p className="py-3 px-2 myparhal">
          We guarantee you an exclusive and premium experience with the highest standards of quality, whether inside the salon or wherever you choose.
        </p>
      </div>

    </div>
  );
}
