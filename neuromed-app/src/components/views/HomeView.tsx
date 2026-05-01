'use client';

import { motion, useScroll, useTransform, useInView, Variants } from 'framer-motion';
import { useRef } from 'react';
import DNASequenceCanvas from '@/components/DNASequenceCanvas';

export default function HomeView() {
  const containerRef = useRef<HTMLDivElement>(null);
  
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  // 0-25%: Hero Split-Fade Animation
  const heroOpacity = useTransform(scrollYProgress, [0, 0.20, 0.25], [1, 1, 0]);
  const heroTitleY = useTransform(scrollYProgress, [0, 0.25], [0, -150]);
  
  const heroSubLeftX = useTransform(scrollYProgress, [0, 0.25], [0, -150]);
  const heroSubRightX = useTransform(scrollYProgress, [0, 0.25], [0, 150]);

  // Adding display properties to prevent clicking when invisible
  const heroDisplay = useTransform(scrollYProgress, (pos) => pos > 0.26 ? "none" : "flex");

  // 25-50%: Service 1 (Mistral 7B)
  const service1Opacity = useTransform(scrollYProgress, [0.25, 0.35, 0.45, 0.50], [0, 1, 1, 0]);
  const service1X = useTransform(scrollYProgress, [0.25, 0.35], [-50, 0]);
  const service1Display = useTransform(scrollYProgress, (pos) => pos > 0.50 || pos < 0.25 ? "none" : "flex");

  // 50-75%: Service 2 (Live Telemedicine)
  const service2Opacity = useTransform(scrollYProgress, [0.50, 0.60, 0.70, 0.75], [0, 1, 1, 0]);
  const service2X = useTransform(scrollYProgress, [0.50, 0.60], [50, 0]);
  const service2Display = useTransform(scrollYProgress, (pos) => pos > 0.75 || pos < 0.50 ? "none" : "flex");

  // 75-100%: Footer
  const footerOpacity = useTransform(scrollYProgress, [0.75, 0.85, 1], [0, 1, 1]);
  const footerDisplay = useTransform(scrollYProgress, (pos) => pos < 0.75 ? "none" : "flex");
  const canvasBlur = useTransform(scrollYProgress, [0.75, 1], ["blur(0px)", "blur(20px)"]);

  // Footer Animation without Audio Sync
  const footerTextRef = useRef<HTMLHeadingElement>(null);
  const isFooterInView = useInView(footerTextRef, { once: true, margin: "-100px" });

  const textVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08, delayChildren: 0.2 }
    }
  };

  const letterVariants: Variants = {
    hidden: { opacity: 0, y: 40, scale: 0.5, filter: "blur(10px)" },
    visible: {
      opacity: 1, y: 0, scale: 1, filter: "blur(0px)",
      transition: { type: "spring", damping: 12, stiffness: 200 }
    }
  };

  return (
    <motion.main 
      ref={containerRef} 
      className="relative w-full h-[400vh] bg-[#050810]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
    >
      {/* DNA Canvas with dynamic blur at the end */}
      <motion.div style={{ filter: canvasBlur }} className="fixed inset-0 pointer-events-none">
        <DNASequenceCanvas />
      </motion.div>

      {/* Scrollytelling Content Overlay */}
      <div className="fixed top-0 left-0 w-full h-screen pointer-events-none flex flex-col justify-center items-center">
        
        {/* HERO INTRO (0-25%) */}
        <motion.div 
          style={{ opacity: heroOpacity, display: heroDisplay }}
          className="absolute inset-0 flex flex-col justify-center items-center text-center px-4"
        >
          {/* Soft vignette effect fading out with the hero block */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-black/80 via-transparent to-transparent pointer-events-none" />
          
          <motion.h1 
            style={{ y: heroTitleY }}
            className="font-display text-7xl md:text-9xl font-bold mb-6 text-white uppercase drop-shadow-[0_0_40px_rgba(0,245,255,0.9)] z-10 relative"
          >
            NEUROMED
          </motion.h1>
          
          <div className="flex gap-3 text-sm md:text-lg text-white font-semibold uppercase tracking-[0.2em] font-sans z-10 relative drop-shadow-[0_4px_8px_rgba(0,0,0,1)]">
            <motion.span style={{ x: heroSubLeftX }}>
              HUMAN INTELLIGENCE,
            </motion.span>
            <motion.span style={{ x: heroSubRightX }}>
              ACCELERATED.
            </motion.span>
          </div>
        </motion.div>

        {/* SERVICE 1: MISTRAL 7B (25-50%) */}
        <motion.div 
          style={{ opacity: service1Opacity, x: service1X, display: service1Display }}
          className="absolute inset-0 flex-col justify-center items-start px-12 md:px-32"
        >
          <div className="max-w-xl bg-black/50 backdrop-blur-md p-8 rounded-2xl border border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.8)]">
            <h2 className="font-display text-4xl md:text-5xl font-bold mb-6 text-white text-glow leading-tight">
              Mistral 7B <br/><span className="text-cyan-500">Precision.</span>
            </h2>
            <p className="text-lg md:text-xl text-gray-300 leading-relaxed font-light">
              Upload complex medical reports and let our fine-tuned AI extract critical biomarkers, summarizing patient data in milliseconds.
            </p>
          </div>
        </motion.div>

        {/* SERVICE 2: TELEMEDICINE (50-75%) */}
        <motion.div 
          style={{ opacity: service2Opacity, x: service2X, display: service2Display }}
          className="absolute inset-0 flex-col justify-center items-end px-12 md:px-32 text-right"
        >
          <div className="max-w-xl bg-black/50 backdrop-blur-md p-8 rounded-2xl border border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.8)] ml-auto">
            <h2 className="font-display text-4xl md:text-5xl font-bold mb-6 text-white text-glow leading-tight">
              Live <span className="text-pink-500">Telemedicine.</span>
            </h2>
            <p className="text-lg md:text-xl text-gray-300 leading-relaxed font-light">
              Connect instantly with specialists globally. Seamless, high-definition video consultations integrated directly with your AI diagnostic data.
            </p>
          </div>
        </motion.div>

        {/* FOOTER (75-100%) */}
        <motion.div 
          style={{ opacity: footerOpacity, display: footerDisplay }}
          className="absolute inset-0 flex-col justify-center items-center pb-12"
        >
          <motion.h2 
            ref={footerTextRef}
            variants={textVariants}
            initial="hidden"
            animate={isFooterInView ? "visible" : "hidden"}
            className="font-display text-5xl md:text-7xl font-bold mb-12 text-white/50 text-glow tracking-tight uppercase text-center mt-[-100px] flex gap-2"
          >
            {"NEUROMED".split("").map((letter, index) => (
              <motion.span key={index} variants={letterVariants} className="inline-block">
                {letter}
              </motion.span>
            ))}
          </motion.h2>
          <div className="glass-panel bg-black/40 px-8 py-6 rounded-2xl max-w-3xl w-full text-center border border-cyan-500/20 shadow-[0_0_40px_rgba(0,245,255,0.15)]">
            <p className="text-sm text-gray-400 font-mono mb-2 uppercase tracking-wide">
              NeuroMed Research Project
            </p>
            <div className="h-[1px] w-full bg-cyan-500/20 my-4" />
            <p className="text-sm text-cyan-500 font-display tracking-widest text-glow">
              TEAM MENTOR: SHRUTHI D &nbsp;|&nbsp; TEAM LEAD: PRUTHVIRAJ
            </p>
            <p className="text-sm text-gray-400 font-display tracking-widest mt-2">
              MEMBERS: SANJANA D, NANDITHA N, LOHITH B
            </p>
          </div>
        </motion.div>

      </div>
    </motion.main>
  );
}
