import { useRef, useEffect, useState } from 'react';

const PhotoCapture = ({ onCapture, isLoading = false }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [photoTaken, setPhotoTaken] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraReady(false);
    setCameraOpen(false);
  };

  const startCamera = async () => {
    try {
      setCameraError('');
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraReady(true);
        setCameraOpen(true);
      }
    } catch (error) {
      setCameraReady(false);
      setCameraOpen(false);
      setCameraError('Camera could not be opened. Allow camera permission and use localhost or HTTPS.');
      console.error('Camera access denied:', error);
    }
  };

  useEffect(() => {
    startCamera();

    return () => {
      stopCamera();
    };
  }, []);

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const context = canvasRef.current.getContext('2d');
    canvasRef.current.width = videoRef.current.videoWidth || 640;
    canvasRef.current.height = videoRef.current.videoHeight || 480;
    
    context.drawImage(videoRef.current, 0, 0);
    
    const imageData = canvasRef.current.toDataURL('image/jpeg', 0.9);
    setPreviewImage(imageData);
    setPhotoTaken(true);
    stopCamera();
  };

  const retakePhoto = () => {
    setPhotoTaken(false);
    setPreviewImage(null);
    window.setTimeout(startCamera, 0);
  };

  const submitPhoto = () => {
    if (previewImage) {
      stopCamera();
      onCapture({
        photo: previewImage,
        timestamp: new Date().toISOString()
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border-2 border-dashed border-indigo-500 bg-gray-950 p-4">
        <p className="mb-3 text-sm text-gray-400">Position your face in the frame</p>
        
        {!photoTaken ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`${cameraOpen ? 'block' : 'hidden'} w-full rounded-lg bg-gray-900`}
            />
            {!cameraOpen ? (
              <div className="flex min-h-48 items-center justify-center rounded-lg bg-gray-900 text-sm text-gray-400">
                Camera is closed
              </div>
            ) : null}
            <canvas ref={canvasRef} className="hidden" />
          </>
        ) : (
          <img src={previewImage} alt="Captured" className="w-full rounded-lg" />
        )}
      </div>

      {cameraError ? (
        <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">
          {cameraError}
        </p>
      ) : null}

      <div className="flex gap-3">
        {!photoTaken ? (
          <>
            {cameraOpen ? (
              <button
                type="button"
                onClick={stopCamera}
                disabled={isLoading}
                className="flex-1 rounded-lg border border-gray-600 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 disabled:opacity-50"
              >
                Close Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={startCamera}
                disabled={isLoading}
                className="flex-1 rounded-lg border border-gray-600 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 disabled:opacity-50"
              >
                Open Camera
              </button>
            )}
            <button
              type="button"
              onClick={capturePhoto}
              disabled={!cameraReady || isLoading}
              className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {isLoading ? 'Processing...' : 'Capture Photo'}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={retakePhoto}
              disabled={isLoading}
              className="flex-1 rounded-lg border border-gray-600 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 disabled:opacity-50"
            >
              Retake
            </button>
            <button
              type="button"
              onClick={submitPhoto}
              disabled={isLoading}
              className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {isLoading ? 'Submitting...' : 'Use Photo'}
            </button>
          </>
        )}
      </div>

      <p className="text-xs text-gray-500 text-center">
        ℹ️ Your photo is used to verify your identity during voting.
      </p>
    </div>
  );
};

export default PhotoCapture;
