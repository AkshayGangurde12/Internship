// import { NavLink } from 'react-router-dom';
// import {
//   FaHouse,
//   FaBullhorn,
//   FaGift,
//   FaChartLine,
//   FaGear,
//   FaComments,
//   FaUser,
// } from "react-icons/fa6";
// import logo from "../assets/image.png";

// const Sidebar = () => {
//   return (
//     <aside className="w-[250px] h-screen fixed top-0 left-0 bg-gradient-to-b from-white to-[#fefefe] border-r border-orange-200 p-6 shadow-md z-50 flex flex-col justify-between">
//       {/* Top Section: Logo & Navigation */}
//       <div>
//         <div className="text-orange-500 font-bold text-xl mb-10 flex items-center gap-3">
//           <img src={logo} alt="KGamify logo" className="w-8 h-8 object-contain" />
//           KGamify Dashboard
//         </div>

//         <nav className="flex flex-col gap-2">
//           <CustomNavLink to="/" icon={<FaHouse />} text="Home" />
//           <CustomNavLink to="/ads" icon={<FaBullhorn />} text="Ads" />
//           <CustomNavLink to="/rewards" icon={<FaGift />} text="Rewards" />
//           <CustomNavLink to="/analytics" icon={<FaChartLine />} text="Analytics" />
//           <CustomNavLink to="/settings" icon={<FaGear />} text="Settings" />
//           <CustomNavLink to="/helpcenter" icon={<FaComments />} text="Help Center" />
//         </nav>
//       </div>

//       {/* Bottom Section: Login Button */}
//       <div className="mt-8">
//         <CustomNavLink to="/login" icon={<FaUser />} text="Login" />
//       </div>
//     </aside>
//   );
// };

// const CustomNavLink = ({ to, icon, text }) => (
//   <NavLink
//     to={to}
//     className={({ isActive }) =>
//       `flex items-center gap-3 px-5 py-3 rounded-2xl text-[16px] font-medium transition-all duration-200 shadow-sm ${
//         isActive
//           ? "bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-md"
//           : "text-gray-700 hover:text-orange-500 hover:bg-orange-100"
//       }`
//     }
//   >
//     <span className="text-[18px]">{icon}</span>
//     <span>{text}</span>
//   </NavLink>
// );

// export default Sidebar;

import { NavLink } from 'react-router-dom';
import {
  FaHouse,
  FaBullhorn,
  FaGift,
  FaChartLine,
  FaGear,
  FaComments,
  FaUser,
  FaTrophy,
} from "react-icons/fa6";
import logo from "../assets/image.png";

const Sidebar = () => {
  return (
    <aside className="w-64 min-w-[256px] h-screen fixed top-0 left-0 bg-gradient-to-b from-white to-[#fefefe] border-r border-orange-200 px-4 py-6 shadow-md z-50 flex flex-col justify-between">
      {/* Top Section: Logo & Navigation */}
      <div>
        <div className="text-orange-500 font-bold text-xl mb-8 flex items-center gap-3 px-2">
          <img src={logo} alt="Brand Admin logo" className="w-8 h-8 object-contain shrink-0" />
          <span className="truncate">Brand Admin</span>
        </div>

        <nav className="flex flex-col gap-1">
          <CustomNavLink to="/" icon={<FaHouse />} text="Dashboard" />
          <CustomNavLink to="/championship" icon={<FaTrophy />} text="Championship" />
          <CustomNavLink to="/ads" icon={<FaBullhorn />} text="Banner Ad" />
          <CustomNavLink to="/rewards" icon={<FaGift />} text="Rewards" />
          <CustomNavLink to="/analytics" icon={<FaChartLine />} text="Analytics" />
          <CustomNavLink to="/settings" icon={<FaGear />} text="Settings" />
          <CustomNavLink to="/helpcenter" icon={<FaComments />} text="Help Center" />
        </nav>
      </div>

      {/* Bottom Section: Logout Button */}
      <div>
        <CustomNavLink to="/login" icon={<FaUser />} text="Logout" />
      </div>
    </aside>
  );
};

const CustomNavLink = ({ to, icon, text }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 w-full overflow-hidden
      ${isActive
        ? 'border border-orange-500 text-orange-500 bg-orange-50'
        : 'text-gray-700 border border-transparent hover:border-orange-400 hover:text-orange-500 hover:bg-orange-50/50'
      }`
    }
  >
    <span className="text-base shrink-0">{icon}</span>
    <span className="truncate whitespace-nowrap">{text}</span>
  </NavLink>
);



export default Sidebar;
