import { useRef, useState, useEffect } from 'react';

const FingerprintCapture = ({ onCapture, isLoading = false }) => {
  const canvasRef = useRef(null);
  const pointsRef = useRef([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [captured, setCaptured] = useState(false);
  const [lineWidth, setLineWidth] = useState(3);

  const prepareCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#818cf8';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  };

  useEffect(() => {
    prepareCanvas();
  }, []);

  const getCanvasPoint = (event) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: Math.round((event.clientX - rect.left) * scaleX),
      y: Math.round((event.clientY - rect.top) * scaleY),
    };
  };

  const startDrawing = (event) => {
    if (isLoading) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setIsDrawing(true);
    setHasDrawn(true);
    setCaptured(false);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCanvasPoint(event);

    pointsRef.current.push({ x, y });
    
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (event) => {
    if (!isDrawing || isLoading) return;

    event.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCanvasPoint(event);

    pointsRef.current.push({ x, y });
    
    ctx.lineWidth = lineWidth;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    pointsRef.current = [];
    prepareCanvas();
    setHasDrawn(false);
    setCaptured(false);
  };

  const captureFingerprint = () => {
    if (!hasDrawn || !pointsRef.current.length) return;
    
    const canvas = canvasRef.current;
    const imageData = canvas.toDataURL('image/png');
    const points = pointsRef.current;

    onCapture({
      pattern: points,
      image: imageData,
      lineWidth
    });
    setCaptured(true);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border-2 border-dashed border-indigo-500 bg-gray-950 p-4">
        <p className="mb-3 text-sm text-gray-400">Draw your fingerprint pattern below (any pattern)</p>
        <canvas
          ref={canvasRef}
          width={300}
          height={200}
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={stopDrawing}
          onPointerCancel={stopDrawing}
          onPointerLeave={stopDrawing}
          className="aspect-[3/2] w-full cursor-crosshair touch-none rounded-lg border border-gray-700 bg-gray-900"
        />
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-sm text-gray-400 mb-2">Line Width: {lineWidth}px</label>
          <input
            type="range"
            min="1"
            max="10"
            value={lineWidth}
            onChange={(e) => setLineWidth(parseInt(e.target.value))}
            disabled={isLoading}
            className="w-full"
          />
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={clearCanvas}
            disabled={!hasDrawn || isLoading}
            className="flex-1 rounded-lg border border-gray-600 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 disabled:opacity-50"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={captureFingerprint}
            disabled={!hasDrawn || isLoading}
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {isLoading ? 'Processing...' : captured ? 'Fingerprint Captured' : 'Capture Fingerprint'}
          </button>
        </div>
      </div>

      {captured ? (
        <p className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-center text-xs text-emerald-200">
          Fingerprint captured. You can continue or clear and capture again.
        </p>
      ) : null}

      <p className="text-xs text-gray-500 text-center">
        ℹ️ Your fingerprint pattern is hashed and stored securely on registration.
      </p>
    </div>
  );
};

export default FingerprintCapture;
