/**
 * frontend/components/FaceBox.js
 * Renders an image with overlaid bounding boxes for each detected face.
 * Uses an HTML canvas to draw boxes + labels on top of the image.
 */

import { useEffect, useRef } from "react";

export default function FaceBox({ imageUrl, detections = [], imageWidth, imageHeight }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !imageUrl || detections.length === 0) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const img = new Image();
    img.src = imageUrl;
    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;

      ctx.drawImage(img, 0, 0);

      detections.forEach((det) => {
        const [x1, y1, x2, y2] = det.bbox;
        const isUnknown = det.name === "Unknown" || det.status === "unknown";
        const color = isUnknown ? "#ef4444" : "#22c55e";

        // Bounding box
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

        // Label background
        const label = isUnknown
          ? "Unknown"
          : `${det.studentName || det.name} (${Math.round((det.confidence || 0) * 100)}%)`;
        ctx.font = "bold 16px sans-serif";
        const textWidth = ctx.measureText(label).width;

        ctx.fillStyle = color;
        ctx.fillRect(x1, y1 - 26, textWidth + 12, 26);

        // Label text
        ctx.fillStyle = "#ffffff";
        ctx.fillText(label, x1 + 6, y1 - 7);
      });
    };
  }, [imageUrl, detections]);

  if (!imageUrl) return null;

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-gray-200 shadow-md">
      <canvas
        ref={canvasRef}
        className="w-full h-auto block"
        style={{ maxHeight: "500px", objectFit: "contain" }}
      />
      {detections.length === 0 && (
        <img src={imageUrl} alt="Uploaded" className="w-full h-auto rounded-xl" />
      )}
    </div>
  );
}
