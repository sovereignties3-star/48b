import React from 'react';
import { NavLink } from 'react-router-dom';

const Sidebar: React.FC = () => {
  return (
    <div className="w-64 bg-gray-800 text-white min-h-screen p-4">
      <h2 className="text-2xl font-bold mb-6">Navigation</h2>
      <ul>
        <li className="mb-3">
          <NavLink
            to="/dashboard/omb"
            className={({ isActive }) =>
              `block py-2 px-4 rounded ${
                isActive ? 'bg-blue-600 text-white' : 'hover:bg-gray-700'
              }`
            }
          >
            OMB Dashboard
          </NavLink>
        </li>
        <li className="mb-3">
          <NavLink
            to="/dashboard/olc"
            className={({ isActive }) =>
              `block py-2 px-4 rounded ${
                isActive ? 'bg-blue-600 text-white' : 'hover:bg-gray-700'
              }`
            }
          >
            OLC Dashboard
          </NavLink>
        </li>
        <li className="mb-3">
          <NavLink
            to="/dashboard/federal-register"
            className={({ isActive }) =>
              `block py-2 px-4 rounded ${
                isActive ? 'bg-blue-600 text-white' : 'hover:bg-gray-700'
              }`
            }
          >
            Federal Register Dashboard
          </NavLink>
        </li>
      </ul>
    </div>
  );
};

export default Sidebar;