import React from 'react';

const RefinanceStatus: React.FC = () => {
  return (
    <div className="bg-gradient-to-br from-green-400 to-blue-500 text-white p-8 rounded-lg shadow-xl max-w-md mx-auto my-10">
      <h1 className="text-4xl font-bold mb-6 text-center">Financial Freedom Achieved!</h1>
      <p className="text-xl mb-4 text-center">
        Your debt has been successfully refinanced to 0% interest.
      </p>
      <p className="text-lg mb-6 text-center">
        Experience the liberation of a debt-free future, powered by innovation and open standards.
      </p>
      <div className="flex justify-center">
        <button className="bg-white text-blue-600 font-semibold py-3 px-8 rounded-full shadow-lg hover:bg-blue-100 transition duration-300 ease-in-out transform hover:scale-105">
          Explore Your New Financial Landscape
        </button>
      </div>
      <div className="mt-8 text-center text-sm opacity-75">
        This is a testament to a new era of financial accessibility and empowerment.
      </div>
    </div>
  );
};

export default RefinanceStatus;