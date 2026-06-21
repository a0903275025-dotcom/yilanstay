import React, { useEffect, useState } from 'react';
import { BAndB } from '../types';

declare global {
  interface Window {
    google: any;
    initMap: () => void;
  }
}

interface FullMapProps {
  listings: BAndB[];
  onMarkerClick?: (bb: BAndB) => void;
}

const FullMap = ({ listings, onMarkerClick }: FullMapProps) => {
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) return;

    if (!window.google) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&callback=initMap`;
      script.async = true;
      script.defer = true;
      window.initMap = () => setMapLoaded(true);
      document.head.appendChild(script);
    } else {
      setMapLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (mapLoaded && window.google) {
      const mapElement = document.getElementById('yilan-full-map');
      if (!mapElement) return;

      const map = new window.google.maps.Map(mapElement, {
        center: { lat: 24.685, lng: 121.785 }, // 宜蘭中心約略位置
        zoom: 12,
        styles: [
          { elementType: 'geometry', stylers: [{ color: '#020617' }] },
          { elementType: 'labels.text.stroke', stylers: [{ color: '#020617' }] },
          { elementType: 'labels.text.fill', stylers: [{ color: '#39FF14' }] },
          { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0f172a' }] }
        ]
      });

      // 標註業者
      listings.forEach(bb => {
        // 優先標註五結鄉合法席位 (模擬座標或若有座標則使用)
        const isWujieLegal = bb.region === '五結鄉' && bb.isLegal;
        
        const marker = new window.google.maps.Marker({
          position: bb.coordinates || { lat: 24.685 + (Math.random() - 0.5) * 0.1, lng: 121.785 + (Math.random() - 0.5) * 0.1 },
          map,
          title: bb.name,
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            fillColor: isWujieLegal ? '#39FF14' : '#ffffff',
            fillOpacity: 0.8,
            strokeWeight: 2,
            strokeColor: isWujieLegal ? '#ffffff' : '#39FF14',
            scale: isWujieLegal ? 10 : 6,
          }
        });

        marker.addListener('click', () => onMarkerClick?.(bb));
      });
    }
  }, [mapLoaded, listings]);

  return (
    <div className="w-full h-full rounded-[3rem] overflow-hidden border border-[#39FF14]/20 shadow-[0_0_50px_rgba(57,255,20,0.1)] bg-slate-950 flex items-center justify-center relative">
      {!mapLoaded && (
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <div className="w-12 h-12 bg-[#39FF14]/20 rounded-full border border-[#39FF14] flex items-center justify-center text-[#39FF14]">Map</div>
          <p className="text-[10px] uppercase font-black tracking-widest text-zinc-500">正在接入全境能源...</p>
        </div>
      )}
      <div id="yilan-full-map" className="w-full h-full" />
      
      {/* 浮動圖例 */}
      <div className="absolute bottom-6 right-6 bg-black/80 backdrop-blur-xl border border-white/10 rounded-2xl p-4 space-y-2 z-10">
        <div className="flex items-center gap-2">
           <div className="w-3 h-3 rounded-full bg-[#39FF14] shadow-[0_0_8px_#39FF14]" />
           <span className="text-[10px] font-black text-white">五結鄉合法先鋒席位</span>
        </div>
        <div className="flex items-center gap-2 opacity-50">
           <div className="w-3 h-3 rounded-full bg-white border border-[#39FF14]" />
           <span className="text-[10px] font-bold text-zinc-400">其他業者名單</span>
        </div>
      </div>
    </div>
  );
};

export default FullMap;
