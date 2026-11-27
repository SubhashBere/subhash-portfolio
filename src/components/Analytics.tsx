import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Google Analytics (GA4) – replace with your own GA_MEASUREMENT_ID
const GA_MEASUREMENT_ID = 'G-XXXXXXXXXX';

export const Analytics = () => {
  const location = useLocation();

  useEffect(() => {
    // Load GA script once
    if (!window.gtag) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
      document.head.appendChild(script);

      window.dataLayer = window.dataLayer || [];
      function gtag(){window.dataLayer.push(arguments);}
      window.gtag = gtag;
      gtag('js', new Date());
      gtag('config', GA_MEASUREMENT_ID);
    }
    // Send page view on route change
    if (window.gtag) {
      window.gtag('event', 'page_view', {
        page_path: location.pathname,
        page_title: document.title,
      });
    }
  }, [location]);

  return null; // this component renders nothing
};
