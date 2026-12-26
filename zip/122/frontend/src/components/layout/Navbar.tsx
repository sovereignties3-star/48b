import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <nav className="bg-gray-800 p-4 shadow-md">
      <div className="container mx-auto flex justify-between items-center">
        <div className="flex items-center space-x-6">
          <Link to="/" className="text-white text-2xl font-bold hover:text-gray-300 transition duration-300">
            Statue Research
          </Link>
          <Link to="/search" className="text-gray-300 hover:text-white transition duration-300">
            Search
          </Link>
          <Link to="/workbench" className="text-gray-300 hover:text-white transition duration-300">
            Workbench
          </Link>
        </div>
        <div className="flex items-center space-x-4">
          {user ? (
            <>
              <span className="text-gray-300">Welcome, {user.username}</span>
              <button
                onClick={logout}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition duration-300"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-gray-300 hover:text-white transition duration-300">
                Login
              </Link>
              <Link to="/register" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition duration-300">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

/*
 * Research Bibliography:
 *
 * - HOLC Guide to Legislative Drafting:
 *   - Forms of legislation
 *   - How Federal statutes are organized (Public Laws, Statutes at Large, United States Code)
 *   - Positive versus non-positive law titles of the U.S. Code
 *   - Working with provisions that are not part of positive law titles of the U.S. Code
 *   - Organization within a bill (sections, subsections, paragraphs, etc.)
 *   - General template for structuring content
 *   - Amending statutes (freestanding vs. amendatory, "inside" vs. "outside" quotes)
 *   - Use of particular legislative provisions (purposes/findings, authorization of appropriations, effective dates)
 *   - Three important conventions ("means" vs. "includes", "shall" vs. "may", singular preferred)
 *   - Sources and additional information
 *
 * - React Router DOM: For declarative routing in React applications.
 *   - https://reactrouter.com/en/main
 *
 * - Tailwind CSS: For utility-first CSS styling.
 *   - https://tailwindcss.com/
 *
 * - Context API (React): For managing global state like authentication status.
 *   - https://react.dev/learn/passing-data-deeply-with-context
 */