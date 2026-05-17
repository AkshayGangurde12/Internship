import React from "react";

const HelpCenter = () => {
  return (
    <div className="flex min-h-screen w-full bg-gray-50">
      {/* Sidebar space - optional if your layout uses fixed sidebar */}
      <div className="ml-[240px] flex flex-1 items-center justify-center p-4 md:p-10">
        <div className="w-full max-w-4xl bg-white p-8 rounded-lg shadow-md">
          <h1 className="text-3xl font-bold text-orange-600 text-center mb-6">Help Center</h1>

          {/* FAQ Section */}
          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 text-center">Frequently Asked Questions</h2>
            <ul className="list-disc list-inside text-gray-700 space-y-2 text-center">
              <li>How can I create a new Ad?</li>
              <li>How are Rewards calculated?</li>
              <li>How to track Analytics like CTR and Impressions?</li>
              <li>Can I edit my Ad after publishing?</li>
            </ul>
          </section>

          {/* Contact Support */}
          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 text-center">Contact Support</h2>
            <p className="text-gray-700 mb-2 text-center">Still need help? Reach out to our support team:</p>
            <p className="text-gray-800 text-center">
              📧 Email: <a href="mailto:support@kgamify.com" className="text-orange-600 underline">support@kgamify.com</a>
            </p>
            <p className="text-gray-800 text-center">📞 Phone: +91-9876543210</p>
          </section>

          {/* Guidelines */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4 text-center">Guidelines</h2>
            <ul className="list-disc list-inside text-gray-700 space-y-2 text-center">
              <li>Always preview your Ad before publishing.</li>
              <li>Use high-quality creatives for better CTR.</li>
              <li>Monitor analytics weekly to improve performance.</li>
              <li>Maintain professionalism in all Reward campaigns.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};

export default HelpCenter;
