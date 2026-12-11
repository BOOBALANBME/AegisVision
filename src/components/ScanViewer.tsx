import { useEffect, useRef, useState } from 'react';
import { SliceData, CTWindowPreset, CaliperMeasurement } from '../types';
import { renderSliceToCanvas, WINDOW_PRESETS, getSimulatedHUAtCoord } from '../utils/dicomRenderer';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sliders,
  Crosshair,
  Ruler,
  Hand,
  ChevronLeft,
  ChevronRight,
  Sun,
  Layers,
  Trash2,
} from 'lucide-react';

interface ScanViewerProps {
  slices: SliceData[];
  currentSliceIndex: number;
  onSliceChange: (index: number) => void;
  showAiMask: boolean;
  maskOpacity: number;
  showUncertainty: boolean;
  uncertaintyOpacity: number;
  isArtifactCase?: boolean;
  calipers: CaliperMeasurement[];
  onCaliperCreated?: (measurement: CaliperMeasurement) => void;
  onClearCalipers?: () => void;
}

export function ScanViewer({
  slices,
  currentSliceIndex,
  onSliceChange,
  showAiMask,
  maskOpacity,
  showUncertainty,
  uncertaintyOpacity,
  isArtifactCase = false,
  calipers,
  onCaliperCreated,
  onClearCalipers,
}: ScanViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // PACS Viewing State
  const [windowPreset, setWindowPreset] = useState<CTWindowPreset>('brain');
  const [windowLevel, setWindowLevel] = useState(WINDOW_PRESETS.brain.level);
  const [windowWidth, setWindowWidth] = useState(WINDOW_PRESETS.brain.width);
  const [zoom, setZoom] = useState(1.0);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [invert, setInvert] = useState(false);
  const [activeTool, setActiveTool] = useState<'pan' | 'hu_probe' | 'caliper'>('hu_probe');

  // Active caliper drawing state
  const [drawingCaliper, setDrawingCaliper] = useState<{ start: { x: number; y: number }; current: { x: number; y: number } } | null>(null);

  // Mouse interaction state
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);

  const currentSlice = slices[currentSliceIndex] || slices[0];

  // Set window preset
  const handleSelectPreset = (presetKey: CTWindowPreset) => {
    setWindowPreset(presetKey);
    setWindowLevel(WINDOW_PRESETS[presetKey].level);
    setWindowWidth(WINDOW_PRESETS[presetKey].width);
  };

  // Reset viewport
  const handleResetView = () => {
    setZoom(1.0);
    setPanOffset({ x: 0, y: 0 });
  };

  // Render loop whenever state changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !currentSlice) return;

    renderSliceToCanvas(canvas, currentSlice, {
      windowPreset,
      windowLevel,
      windowWidth,
      showAiMask,
      maskOpacity,
      showUncertainty,
      uncertaintyOpacity,
      zoom,
      panOffset,
      invert,
      activeTool,
      calipers,
      currentCaliperDrawing: drawingCaliper,
      probePosition: mousePos,
      isArtifactCase,
    });
  }, [
    currentSlice,
    windowPreset,
    windowLevel,
    windowWidth,
    showAiMask,
    maskOpacity,
    showUncertainty,
    uncertaintyOpacity,
    zoom,
    panOffset,
    invert,
    activeTool,
    calipers,
    drawingCaliper,
    mousePos,
    isArtifactCase,
  ]);

  // Mouse / Pointer handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setIsMouseDown(true);
    setDragStart({ x, y });

    if (activeTool === 'caliper') {
      setDrawingCaliper({ start: { x, y }, current: { x, y } });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setMousePos({ x, y });

    if (!isMouseDown) return;

    if (activeTool === 'pan') {
      const dx = x - dragStart.x;
      const dy = y - dragStart.y;
      setPanOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
      setDragStart({ x, y });
    } else if (activeTool === 'caliper' && drawingCaliper) {
      setDrawingCaliper((prev) => (prev ? { ...prev, current: { x, y } } : null));
    }
  };

  const handleMouseUp = () => {
    if (activeTool === 'caliper' && drawingCaliper) {
      const dx = drawingCaliper.current.x - drawingCaliper.start.x;
      const dy = drawingCaliper.current.y - drawingCaliper.start.y;
      const distPx = Math.sqrt(dx * dx + dy * dy);
      if (distPx > 8) {
        const mm = distPx * 0.45;
        const newCaliper: CaliperMeasurement = {
          id: `cal-${Date.now()}`,
          type: 'midline_shift',
          startPoint: drawingCaliper.start,
          endPoint: drawingCaliper.current,
          distanceMm: mm,
          label: calipers.length === 0 ? 'Midline Shift' : `Measurement ${calipers.length + 1}`,
        };
        if (onCaliperCreated) onCaliperCreated(newCaliper);
      }
      setDrawingCaliper(null);
    }
    setIsMouseDown(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (e.deltaY > 0) {
      if (currentSliceIndex < slices.length - 1) onSliceChange(currentSliceIndex + 1);
    } else {
      if (currentSliceIndex > 0) onSliceChange(currentSliceIndex - 1);
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-xl flex flex-col h-full overflow-hidden select-none">
      {/* Top PACS Toolbar */}
      <div className="p-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        {/* Window Preset Selector */}
        <div className="flex items-center gap-1">
          <span className="text-slate-400 text-[11px] mr-1 hidden sm:inline">Window:</span>
          {(Object.keys(WINDOW_PRESETS) as CTWindowPreset[]).map((key) => {
            const p = WINDOW_PRESETS[key];
            const isSelected = windowPreset === key;
            return (
              <button
                key={key}
                onClick={() => handleSelectPreset(key)}
                className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                  isSelected
                    ? 'bg-cyan-950 text-cyan-300 border border-cyan-700/80'
                    : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700'
                }`}
                title={p.desc}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Interactive Tool Selector */}
        <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
          <button
            onClick={() => setActiveTool('hu_probe')}
            className={`p-1.5 rounded transition-colors ${
              activeTool === 'hu_probe' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="HU Probe (Hover over pixels to read Hounsfield Units)"
          >
            <Crosshair className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setActiveTool('caliper')}
            className={`p-1.5 rounded transition-colors ${
              activeTool === 'caliper' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Caliper Ruler (Click & drag to measure midline shift or diameter in mm)"
          >
            <Ruler className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setActiveTool('pan')}
            className={`p-1.5 rounded transition-colors ${
              activeTool === 'pan' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Pan / Drag Viewport"
          >
            <Hand className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Viewport Zoom & Invert */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setZoom((z) => Math.min(z + 0.2, 3.0))}
            className="p-1.5 bg-slate-800 text-slate-300 hover:text-white rounded"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(z - 0.2, 0.6))}
            className="p-1.5 bg-slate-800 text-slate-300 hover:text-white rounded"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleResetView}
            className="p-1.5 bg-slate-800 text-slate-300 hover:text-white rounded"
            title="Reset Pan/Zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setInvert((inv) => !inv)}
            className={`p-1.5 rounded transition-colors ${invert ? 'bg-cyan-950 text-cyan-300' : 'bg-slate-800 text-slate-300 hover:text-white'}`}
            title="Invert Grayscale (Monochrome 1/2)"
          >
            <Sun className="w-3.5 h-3.5" />
          </button>
          {calipers.length > 0 && onClearCalipers && (
            <button
              onClick={onClearCalipers}
              className="p-1.5 bg-rose-950/60 text-rose-300 hover:bg-rose-900 rounded"
              title="Clear Calipers"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Canvas Viewport */}
      <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden min-h-[380px] cursor-crosshair">
        <canvas
          ref={canvasRef}
          width={512}
          height={512}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onWheel={handleWheel}
          className="max-w-full max-h-full aspect-square object-contain border border-slate-900"
        />

        {/* Slice Scrub overlay pill */}
        <div className="absolute bottom-3 left-3 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs text-slate-300 font-mono">
          <button
            onClick={() => currentSliceIndex > 0 && onSliceChange(currentSliceIndex - 1)}
            disabled={currentSliceIndex === 0}
            className="p-1 hover:text-white disabled:opacity-30"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span>
            Slice <strong className="text-white">{currentSliceIndex + 1}</strong> / {slices.length}
          </span>
          <button
            onClick={() => currentSliceIndex < slices.length - 1 && onSliceChange(currentSliceIndex + 1)}
            disabled={currentSliceIndex === slices.length - 1}
            className="p-1 hover:text-white disabled:opacity-30"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Active Tool Mode Indicator */}
        <div className="absolute bottom-3 right-3 bg-slate-900/90 border border-slate-800 px-2.5 py-1 rounded-lg text-[11px] text-cyan-400 font-mono">
          {activeTool === 'hu_probe' && 'TOOL: HU Live Probe (Hover scan)'}
          {activeTool === 'caliper' && 'TOOL: Caliper Measure (Click & drag)'}
          {activeTool === 'pan' && 'TOOL: Viewport Pan (Drag scan)'}
        </div>
      </div>

      {/* Bottom Slice Navigation Slider Bar */}
      <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center gap-3">
        <span className="text-xs text-slate-400 whitespace-nowrap font-mono">Slice Scrub:</span>
        <input
          type="range"
          min="0"
          max={slices.length - 1}
          value={currentSliceIndex}
          onChange={(e) => onSliceChange(parseInt(e.target.value, 10))}
          className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded appearance-none cursor-pointer"
        />
        <div className="text-xs font-mono text-slate-300 w-28 text-right whitespace-nowrap">
          {currentSlice.positionZ.toFixed(1)} mm Z
        </div>
      </div>
    </div>
  );
}
