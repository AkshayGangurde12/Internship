// src/utils/analytics.js
import ReactGA from "react-ga4";

// ✅ Initialize Google Analytics 4
export const initGA = () => {
  ReactGA.initialize("G-JK82FV94LM");
};

// ✅ Track a page view (used on route change)
export const trackPageView = (path) => {
  ReactGA.send({ hitType: "pageview", page: path });
};

// ✅ Track custom events (like button clicks)
export const trackEvent = ({ category, action, label }) => {
  ReactGA.event({
    category,
    action,
    label,
  });
};
