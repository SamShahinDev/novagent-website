// Additional Enhancements for NovaGent AI OS Waitlist Page

// 1. Enhanced Loading Animation Component
export const TheatreLoadingSkeleton = () => (
  <div className="space-y-4 p-8">
    {[...Array(5)].map((_, i) => (
      <div key={i} className="animate-pulse">
        <div className="flex items-start space-x-3">
          <div className="w-24 h-4 bg-gray-700/50 rounded" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-700/30 rounded w-3/4" />
            <div className="h-3 bg-gray-700/20 rounded w-1/2" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

// 2. Enhanced Card Hover Effect (add to any card component)
export const enhancedCardStyles = `
  transform-gpu transition-all duration-300 ease-out
  hover:scale-[1.02] hover:shadow-2xl hover:shadow-purple-500/20
  hover:-translate-y-1 hover:border-purple-400/70
  active:scale-[0.98] active:transition-none
`;

// 3. Smooth Scroll with Progress Indicator
export const useScrollProgress = () => {
  const [scrollProgress, setScrollProgress] = React.useState(0);
  
  React.useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = (window.scrollY / totalHeight) * 100;
      setScrollProgress(progress);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  return scrollProgress;
};

// 4. Enhanced Form Field Component with Animation
export const AnimatedFormField = ({ 
  label, 
  name, 
  type = 'text', 
  value, 
  onChange, 
  error, 
  placeholder,
  required 
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="relative"
  >
    <label 
      htmlFor={name} 
      className={`block text-sm font-medium mb-2 transition-colors ${
        error ? 'text-red-400' : 'text-gray-300'
      }`}
    >
      {label} {required && <span className="text-red-400">*</span>}
    </label>
    <div className="relative">
      <input
        type={type}
        id={name}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`
          w-full px-4 py-3 bg-black/50 rounded-lg 
          transition-all duration-200 outline-none
          ${error 
            ? 'border-2 border-red-500 focus:border-red-400' 
            : 'border border-gray-700 focus:border-purple-500'
          }
          focus:ring-2 focus:ring-purple-500/20
          hover:border-gray-600
        `}
        placeholder={placeholder}
        required={required}
      />
      {error && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute right-3 top-1/2 -translate-y-1/2"
        >
          <AlertCircle className="w-5 h-5 text-red-400" />
        </motion.div>
      )}
    </div>
    {error && (
      <motion.p
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        className="text-sm text-red-400 mt-1"
      >
        {error}
      </motion.p>
    )}
  </motion.div>
);

// 5. Success Animation Component
export const SuccessAnimation = () => (
  <motion.div
    initial={{ scale: 0 }}
    animate={{ scale: 1 }}
    transition={{ type: "spring", stiffness: 200, damping: 20 }}
    className="flex flex-col items-center justify-center p-12"
  >
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ delay: 0.2 }}
      className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mb-6"
    >
      <Check className="w-10 h-10 text-white" />
    </motion.div>
    <motion.h3
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="text-2xl font-bold mb-2"
    >
      You're on the list!
    </motion.h3>
    <motion.p
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="text-gray-400 text-center"
    >
      We'll be in touch soon with your early access invitation.
    </motion.p>
  </motion.div>
);

// 6. Mobile Touch Optimization Hook
export const useTouchOptimization = () => {
  React.useEffect(() => {
    // Disable bounce on iOS
    document.addEventListener('touchmove', (e) => {
      if (e.scale !== 1) e.preventDefault();
    }, { passive: false });
    
    // Add touch feedback
    const buttons = document.querySelectorAll('button, a');
    buttons.forEach(btn => {
      btn.addEventListener('touchstart', () => {
        btn.style.opacity = '0.7';
      });
      btn.addEventListener('touchend', () => {
        btn.style.opacity = '1';
      });
    });
  }, []);
};

// 7. Performance Monitoring Hook
export const usePerformanceMonitoring = () => {
  React.useEffect(() => {
    // Monitor page load performance
    window.addEventListener('load', () => {
      const perfData = performance.getEntriesByType('navigation')[0];
      if (perfData) {
        console.log('Page Load Performance:', {
          domContentLoaded: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
          loadComplete: perfData.loadEventEnd - perfData.loadEventStart,
          totalTime: perfData.loadEventEnd - perfData.fetchStart
        });
      }
    });
    
    // Monitor FPS
    let lastTime = performance.now();
    let frames = 0;
    
    const checkFPS = () => {
      frames++;
      const currentTime = performance.now();
      
      if (currentTime >= lastTime + 1000) {
        const fps = Math.round((frames * 1000) / (currentTime - lastTime));
        if (fps < 30) {
          console.warn('Low FPS detected:', fps);
        }
        frames = 0;
        lastTime = currentTime;
      }
      
      requestAnimationFrame(checkFPS);
    };
    
    requestAnimationFrame(checkFPS);
  }, []);
};

// 8. Enhanced Analytics Tracking
export const Analytics = {
  trackEvent: (eventName, properties = {}) => {
    // Google Analytics
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', eventName, {
        event_category: 'NovaGent_Waitlist',
        ...properties
      });
    }
    
    // Custom analytics endpoint
    if (process.env.NODE_ENV === 'production') {
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: eventName,
          properties,
          timestamp: new Date().toISOString(),
          url: window.location.href
        })
      }).catch(console.error);
    }
  },
  
  trackTiming: (category, variable, time) => {
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', 'timing_complete', {
        event_category: category,
        name: variable,
        value: time
      });
    }
  }
};

// Example usage in component:
/*
const EnhancedComponent = () => {
  const scrollProgress = useScrollProgress();
  useTouchOptimization();
  usePerformanceMonitoring();
  
  return (
    <>
      {/* Progress bar */}
      <div className="fixed top-0 left-0 w-full h-1 bg-gray-900 z-50">
        <div 
          className="h-full bg-gradient-to-r from-purple-600 to-pink-600 transition-all duration-100"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>
      
      {/* Rest of component */}
    </>
  );
};
*/