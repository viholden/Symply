import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, Sparkles, Users } from 'lucide-react';

const HomePage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen overflow-hidden relative">
      {/* Parallax Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary-50 via-calming-mint to-primary-100">
        <div className="absolute inset-0 opacity-30">
          <div className="animate-parallax bg-gradient-to-b from-transparent via-primary-200/20 to-transparent h-[200vh]"></div>
        </div>
      </div>

      {/* Floating Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-20 left-20 w-20 h-20 bg-calming-sage/20 rounded-full"
          animate={{ y: [0, -20, 0] }}
          transition={{ duration: 4, repeat: Infinity }}
        />
        <motion.div
          className="absolute top-40 right-32 w-16 h-16 bg-primary-300/30 rounded-full"
          animate={{ y: [0, 15, 0] }}
          transition={{ duration: 3, repeat: Infinity, delay: 1 }}
        />
        <motion.div
          className="absolute bottom-32 left-1/4 w-12 h-12 bg-calming-lavender/40 rounded-full"
          animate={{ y: [0, -25, 0] }}
          transition={{ duration: 5, repeat: Infinity, delay: 2 }}
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mb-8"
        >
          <h1 className="text-6xl md:text-8xl font-bold text-primary-800 mb-4 animate-float">
            Symply
          </h1>
          <div className="flex items-center justify-center space-x-2 text-primary-600">
            <Heart className="w-6 h-6 text-red-400 animate-pulse" />
            <Sparkles className="w-5 h-5 text-yellow-400 animate-pulse" />
            <Users className="w-6 h-6 text-blue-400 animate-pulse" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="max-w-2xl mb-12"
        >
          <p className="text-xl md:text-2xl text-primary-700 font-medium leading-relaxed">
            Track your symptoms. Get clear insights. Talk to your doctor with confidence.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.6 }}
        >
          <button
            onClick={() => navigate('/dashboard')}
            className="btn-primary text-lg px-8 py-4 rounded-2xl group relative overflow-hidden"
          >
            <span className="relative z-10 flex items-center space-x-2">
              <span>Start Logging Symptoms</span>
              <motion.div
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                →
              </motion.div>
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-primary-600 to-primary-500 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"></div>
          </button>
        </motion.div>

        {/* Trust Indicators */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 1 }}
          className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl"
        >
          <div className="glass-card p-6 rounded-2xl text-center">
            <Heart className="w-8 h-8 text-red-400 mx-auto mb-3" />
            <h3 className="font-semibold text-primary-800 mb-2">Gentle Tracking</h3>
            <p className="text-primary-600 text-sm">Easy, stress-free symptom logging designed for your comfort</p>
          </div>
          <div className="glass-card p-6 rounded-2xl text-center">
            <Sparkles className="w-8 h-8 text-yellow-400 mx-auto mb-3" />
            <h3 className="font-semibold text-primary-800 mb-2">Clear Insights</h3>
            <p className="text-primary-600 text-sm">Understand patterns and triggers with beautiful visualizations</p>
          </div>
          <div className="glass-card p-6 rounded-2xl text-center">
            <Users className="w-8 h-8 text-blue-400 mx-auto mb-3" />
            <h3 className="font-semibold text-primary-800 mb-2">Better Communication</h3>
            <p className="text-primary-600 text-sm">Share comprehensive reports with your healthcare team</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default HomePage;
