'use client';

import { useEffect, useRef } from 'react';
import { useScroll, useTransform } from 'framer-motion';

export default function DNASequenceCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { scrollYProgress } = useScroll();

  // Load all images
  const frameCount = 240;
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const isLoadedRef = useRef(false);

  useEffect(() => {
    // Preload images
    const loadImages = async () => {
      for (let i = 1; i <= frameCount; i++) {
        const img = new Image();
        const paddedIndex = String(i).padStart(3, '0');
        img.src = `/frames/ezgif-frame-${paddedIndex}.jpg`;
        imagesRef.current.push(img);
      }
      isLoadedRef.current = true;
      // Draw first frame once loaded
      imagesRef.current[0].onload = () => {
        requestAnimationFrame(() => drawFrame(0));
      };
    };

    loadImages();

    // Handle Resize
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
        // Redraw current frame
        const currentFrameIndex = Math.round(scrollYProgress.get() * (frameCount - 1));
        drawFrame(currentFrameIndex);
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const drawFrame = (frameIndex: number) => {
    if (!canvasRef.current || !imagesRef.current[frameIndex]) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    const img = imagesRef.current[frameIndex];
    if (!img.complete) return;

    const canvas = canvasRef.current;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Calculate aspect ratio to fit the canvas while covering
    const canvasRatio = canvas.width / canvas.height;
    const imgRatio = img.width / img.height;
    
    let drawWidth = canvas.width;
    let drawHeight = canvas.height;
    let offsetX = 0;
    let offsetY = 0;

    if (canvasRatio > imgRatio) {
      // Canvas is wider than image (e.g. ultra-wide display)
      drawHeight = canvas.width / imgRatio;
      offsetY = (canvas.height - drawHeight) / 2;
    } else {
      // Canvas is taller than image
      drawWidth = canvas.height * imgRatio;
      offsetX = (canvas.width - drawWidth) / 2;
    }

    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
  };

  useEffect(() => {
    // Sync scroll with frame sequence
    const unsubscribe = scrollYProgress.on('change', (latest) => {
      const frameIndex = Math.min(
        frameCount - 1,
        Math.max(0, Math.floor(latest * (frameCount - 1)))
      );
      requestAnimationFrame(() => drawFrame(frameIndex));
    });

    return () => unsubscribe();
  }, [scrollYProgress]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed top-0 left-0 w-full h-full object-cover z-0 pointer-events-none"
    />
  );
}
