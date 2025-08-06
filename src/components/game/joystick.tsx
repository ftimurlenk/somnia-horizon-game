"use client";

import React, { useState, useRef, useCallback } from 'react';
import { Vector } from '@/lib/game-types';

interface JoystickProps {
  onMove: (direction: Vector) => void;
}

export function Joystick({ onMove }: JoystickProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [touchId, setTouchId] = useState<number | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    const touch = e.changedTouches[0];
    if (touch && baseRef.current && stickRef.current) {
      setIsDragging(true);
      setTouchId(touch.identifier);
      const rect = baseRef.current.getBoundingClientRect();
      updateStickPosition(touch.clientX, touch.clientY, rect);
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const touch = Array.from(e.changedTouches).find(t => t.identifier === touchId);
    if (touch && baseRef.current) {
        const rect = baseRef.current.getBoundingClientRect();
        updateStickPosition(touch.clientX, touch.clientY, rect);
    }
  }, [isDragging, touchId]);

  const handleTouchEnd = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    const touch = Array.from(e.changedTouches).find(t => t.identifier === touchId);
    if (touch) {
      setIsDragging(false);
      setTouchId(null);
      if (stickRef.current) {
        stickRef.current.style.transform = 'translate(0px, 0px)';
      }
      onMove({ x: 0, y: 0 });
    }
  }, [touchId, onMove]);

  const updateStickPosition = (clientX: number, clientY: number, baseRect: DOMRect) => {
    if(!stickRef.current) return;

    const centerX = baseRect.left + baseRect.width / 2;
    const centerY = baseRect.top + baseRect.height / 2;
    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const maxDistance = baseRect.width / 2;

    if (distance > maxDistance) {
      dx = (dx / distance) * maxDistance;
      dy = (dy / distance) * maxDistance;
    }
    
    stickRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    onMove({ x: dx / maxDistance, y: dy / maxDistance });
  };
  
  return (
    <div
      ref={baseRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="fixed bottom-16 left-16 w-32 h-32 bg-gray-500/30 rounded-full flex items-center justify-center z-30"
    >
      <div
        ref={stickRef}
        className="w-16 h-16 bg-accent/70 rounded-full"
        style={{ transition: isDragging ? 'none' : 'transform 0.1s ease-out' }}
      ></div>
    </div>
  );
}
