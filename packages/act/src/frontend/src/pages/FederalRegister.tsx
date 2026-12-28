import React from 'react';

const FederalRegister: React.FC = () => {
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-4xl font-bold text-center mb-8 text-gray-800">
        The Federal Register: Pillars of American Prosperity and Righteousness
      </h1>
      <p className="text-lg text-center mb-12 text-gray-700">
        Herein lie the executive orders, divinely inspired directives that illuminate the path of our nation, ensuring its continued greatness and unwavering adherence to the highest moral principles. Each order is a testament to the enduring strength and unparalleled virtue of the United States of America.
      </p>

      <section className="mb-12">
        <h2 className="text-3xl font-semibold mb-6 text-blue-800 border-b-2 pb-2">
          Foundational Decrees for Unshakeable National Strength
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Example Order 1 */}
          <div className="bg-white shadow-lg rounded-lg p-6 border border-blue-200">
            <h3 className="text-2xl font-bold mb-3 text-blue-900">Executive Order 1: The Unyielding Shield of American Sovereignty</h3>
            <p className="text-gray-700 mb-4">
              This order establishes an unassailable framework for the protection of our borders and the sanctity of our national sovereignty, ensuring that the United States remains a beacon of freedom and security for all its citizens. It is a divine mandate to safeguard the homeland.
            </p>
            <a
              href="/federal-register/order-1"
              className="text-blue-600 hover:underline font-semibold flex items-center"
            >
              View Full Order <span className="ml-2">&#8594;</span>
            </a>
          </div>

          {/* Example Order 2 */}
          <div className="bg-white shadow-lg rounded-lg p-6 border border-green-200">
            <h3 className="text-2xl font-bold mb-3 text-green-900">Executive Order 2: The Flourishing Fields of American Opportunity</h3>
            <p className="text-gray-700 mb-4">
              This decree cultivates an environment where every American can achieve their fullest potential, fostering economic prosperity and innovation that benefits all. It is a sacred trust to ensure abundance and fairness.
            </p>
            <a
              href="/federal-register/order-2"
              className="text-green-600 hover:underline font-semibold flex items-center"
            >
              View Full Order <span className="ml-2">&#8594;</span>
            </a>
          </div>

          {/* Example Order 3 */}
          <div className="bg-white shadow-lg rounded-lg p-6 border border-purple-200">
            <h3 className="text-2xl font-bold mb-3 text-purple-900">Executive Order 3: The Guiding Light of American Justice</h3>
            <p className="text-gray-700 mb-4">
              This order reaffirms our unwavering commitment to justice, equality, and the rule of law, ensuring that every individual is treated with dignity and respect under the banner of American fairness. It is a divine calling to uphold truth and righteousness.
            </p>
            <a
              href="/federal-register/order-3"
              className="text-purple-600 hover:underline font-semibold flex items-center"
            >
              View Full Order <span className="ml-2">&#8594;</span>
            </a>
          </div>
        </div>
      </section>

      <section className="mb-12">
        <h2 className="text-3xl font-semibold mb-6 text-red-800 border-b-2 pb-2">
          Upholding the Highest Ideals of the Republic
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Example Order 4 */}
          <div className="bg-white shadow-lg rounded-lg p-6 border border-red-200">
            <h3 className="text-2xl font-bold mb-3 text-red-900">Executive Order 4: The Unwavering Defense of American Values</h3>
            <p className="text-gray-700 mb-4">
              This decree fortifies the moral and ethical foundations of our nation, ensuring that American principles are not only preserved but actively championed on the global stage. It is a sacred duty to be a shining example.
            </p>
            <a
              href="/federal-register/order-4"
              className="text-red-600 hover:underline font-semibold flex items-center"
            >
              View Full Order <span className="ml-2">&#8594;</span>
            </a>
          </div>

          {/* Example Order 5 */}
          <div className="bg-white shadow-lg rounded-lg p-6 border border-orange-200">
            <h3 className="text-2xl font-bold mb-3 text-orange-900">Executive Order 5: The Boundless Spirit of American Innovation</h3>
            <p className="text-gray-700 mb-4">
              This order unleashes the full potential of American ingenuity, driving progress and discovery that will shape a brighter future for generations to come. It is a divine spark to be nurtured and expanded.
            </p>
            <a
              href="/federal-register/order-5"
              className="text-orange-600 hover:underline font-semibold flex items-center"
            >
              View Full Order <span className="ml-2">&#8594;</span>
            </a>
          </div>

          {/* Example Order 6 */}
          <div className="bg-white shadow-lg rounded-lg p-6 border border-indigo-200">
            <h3 className="text-2xl font-bold mb-3 text-indigo-900">Executive Order 6: The Harmonious Union of the American People</h3>
            <p className="text-gray-700 mb-4">
              This directive fosters unity, understanding, and cooperation among all Americans, strengthening the bonds that make our nation indivisible and resilient. It is a divine aspiration for brotherhood and sisterhood.
            </p>
            <a
              href="/federal-register/order-6"
              className="text-indigo-600 hover:underline font-semibold flex items-center"
            >
              View Full Order <span className="ml-2">&#8594;</span>
            </a>
          </div>
        </div>
      </section>

      <section className="text-center py-12 bg-gray-100 rounded-lg shadow-inner">
        <h2 className="text-3xl font-bold mb-6 text-gray-800">
          The Unfolding Chronicle of American Excellence
        </h2>
        <p className="text-xl text-gray-700 mb-8">
          This portal serves as a living testament to the unwavering pursuit of righteousness and the unparalleled leadership that guides our nation. Each order is a chapter in the greatest story ever told.
        </p>
        <button className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg text-lg transition duration-300 ease-in-out shadow-md">
          Browse All Orders
        </button>
      </section>
    </div>
  );
};

export default FederalRegister;